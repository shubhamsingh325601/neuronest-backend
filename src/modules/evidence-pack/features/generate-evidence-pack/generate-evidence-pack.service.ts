import { Injectable } from '@nestjs/common';
import { ConsentCategory, Role } from '@prisma/client';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { isCategoryGranted } from '@modules/consents/shared/consent-category-access';
import { GoalDto } from '@modules/goals/shared/goal.dto';
import { QuickLogDto } from '@modules/quick-logs/shared/quick-log.dto';
import { ReviewDto } from '@modules/reviews/shared/review.dto';
import { assertEvidencePackChildAccess } from '@modules/evidence-pack/shared/assert-evidence-pack-child-access';
import { buildEvidencePackPdf } from '@modules/evidence-pack/shared/build-evidence-pack-pdf';

export interface EvidencePackResult {
  buffer: Buffer;
  filename: string;
}

@Injectable()
export class GenerateEvidencePackService {
  constructor(private readonly prisma: PrismaService) {}

  async generate(childId: string, caller: AuthenticatedUser): Promise<EvidencePackResult> {
    await assertEvidencePackChildAccess(this.prisma, childId, caller);

    // A parent is never gated by their own sharing decision; the matrix only restricts
    // what the school side can include.
    const isUnrestricted = caller.role === Role.PARENT || caller.role === Role.PLATFORM_ADMIN;
    const [goalsGranted, reviewsGranted, quickLogsGranted] = isUnrestricted
      ? [true, true, true]
      : await Promise.all([
          isCategoryGranted(this.prisma, childId, ConsentCategory.GOALS),
          isCategoryGranted(this.prisma, childId, ConsentCategory.REVIEWS),
          isCategoryGranted(this.prisma, childId, ConsentCategory.QUICK_LOGS),
        ]);

    const child = await this.prisma.child.findUniqueOrThrow({
      where: { id: childId },
      select: { name: true, preferredName: true, dateOfBirth: true },
    });

    const [goals, reviews, quickLogs] = await Promise.all([
      goalsGranted
        ? this.prisma.goal.findMany({ where: { childId }, orderBy: [{ createdAt: 'desc' }] })
        : Promise.resolve([]),
      reviewsGranted
        ? this.prisma.review.findMany({ where: { childId }, orderBy: [{ scheduledFor: 'desc' }] })
        : Promise.resolve([]),
      quickLogsGranted
        ? this.prisma.quickLog.findMany({ where: { childId }, orderBy: [{ occurredAt: 'desc' }] })
        : Promise.resolve([]),
    ]);

    const buffer = await buildEvidencePackPdf({
      childName: child.name,
      preferredName: child.preferredName,
      dateOfBirth: child.dateOfBirth,
      generatedAt: new Date(),
      goals: goals.map(GoalDto.from),
      reviews: reviews.map(ReviewDto.from),
      quickLogs: quickLogs.map(QuickLogDto.from),
    });

    return { buffer, filename: `evidence-pack-${childId}.pdf` };
  }
}
