import { Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { AdhdFeedbackEntryDto } from '@modules/adhd-feedback/shared/adhd-feedback.dto';
import { assertAdhdFeedbackClassChildAccess } from '@modules/adhd-feedback/shared/assert-adhd-feedback-class-child-access';

/** `adhd-feedback:write:class` — also gates reading a child's titration diary back. No pagination - bounded by business rule. */
@Injectable()
export class ListAdhdFeedbackClassService {
  constructor(private readonly prisma: PrismaService) {}

  async list(childId: string, caller: AuthenticatedUser): Promise<AdhdFeedbackEntryDto[]> {
    await assertAdhdFeedbackClassChildAccess(this.prisma, childId, caller);

    const rows = await this.prisma.adhdFeedbackEntry.findMany({
      where: { childId },
      orderBy: [{ recordedAt: 'desc' }, { id: 'desc' }],
    });
    return rows.map(AdhdFeedbackEntryDto.from);
  }
}
