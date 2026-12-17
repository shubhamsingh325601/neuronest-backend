import { Injectable } from '@nestjs/common';
import { ConsentCategory, Role } from '@prisma/client';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { isCategoryGranted } from '@modules/consents/shared/consent-category-access';
import { GoalDto } from '@modules/goals/shared/goal.dto';
import { QuickLogDto } from '@modules/quick-logs/shared/quick-log.dto';
import { ReviewDto } from '@modules/reviews/shared/review.dto';
import { assertPassportChildAccess } from '@modules/passport/shared/assert-passport-child-access';
import { PassportDto } from '@modules/passport/shared/passport.dto';

@Injectable()
export class GetChildPassportService {
  constructor(private readonly prisma: PrismaService) {}

  async get(childId: string, caller: AuthenticatedUser): Promise<PassportDto> {
    await assertPassportChildAccess(this.prisma, childId, caller);

    // A parent is never gated by their own sharing decision; the matrix only restricts
    // what the school side sees.
    const isUnrestricted = caller.role === Role.PARENT || caller.role === Role.PLATFORM_ADMIN;
    const [passportGranted, quickLogsGranted, goalsGranted, reviewsGranted] = isUnrestricted
      ? [true, true, true, true]
      : await Promise.all([
          isCategoryGranted(this.prisma, childId, ConsentCategory.PASSPORT),
          isCategoryGranted(this.prisma, childId, ConsentCategory.QUICK_LOGS),
          isCategoryGranted(this.prisma, childId, ConsentCategory.GOALS),
          isCategoryGranted(this.prisma, childId, ConsentCategory.REVIEWS),
        ]);

    const child = await this.prisma.child.findUniqueOrThrow({
      where: { id: childId },
      select: { id: true, name: true, preferredName: true, dateOfBirth: true, accommodations: true },
    });

    const [quickLogs, goals, reviews] = await Promise.all([
      quickLogsGranted
        ? this.prisma.quickLog.findMany({ where: { childId }, orderBy: [{ occurredAt: 'desc' }] })
        : Promise.resolve([]),
      goalsGranted
        ? this.prisma.goal.findMany({ where: { childId }, orderBy: [{ createdAt: 'desc' }] })
        : Promise.resolve([]),
      reviewsGranted
        ? this.prisma.review.findMany({ where: { childId }, orderBy: [{ scheduledFor: 'desc' }] })
        : Promise.resolve([]),
    ]);

    return {
      childId: child.id,
      childName: child.name,
      preferredName: child.preferredName,
      dateOfBirth: child.dateOfBirth,
      accommodations: passportGranted ? child.accommodations : null,
      quickLogs: quickLogs.map(QuickLogDto.from),
      goals: goals.map(GoalDto.from),
      reviews: reviews.map(ReviewDto.from),
      sharing: {
        passport: passportGranted,
        quickLogs: quickLogsGranted,
        goals: goalsGranted,
        reviews: reviewsGranted,
      },
    };
  }
}
