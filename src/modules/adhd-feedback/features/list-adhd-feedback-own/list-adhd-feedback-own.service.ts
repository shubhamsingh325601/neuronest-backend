import { Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { AdhdFeedbackEntryDto } from '@modules/adhd-feedback/shared/adhd-feedback.dto';

/**
 * `adhd-feedback:write:own` — PARENT's own child's titration diary. No pagination - bounded by
 * business rule, same as goals/reviews. An empty list (no child yet) is a normal read result.
 */
@Injectable()
export class ListAdhdFeedbackOwnService {
  constructor(private readonly prisma: PrismaService) {}

  async list(caller: AuthenticatedUser): Promise<AdhdFeedbackEntryDto[]> {
    const child = await this.prisma.child.findUnique({
      where: { parentId: caller.id },
      select: { id: true },
    });
    if (!child) {
      return [];
    }

    const rows = await this.prisma.adhdFeedbackEntry.findMany({
      where: { childId: child.id },
      orderBy: [{ recordedAt: 'desc' }, { id: 'desc' }],
    });
    return rows.map(AdhdFeedbackEntryDto.from);
  }
}
