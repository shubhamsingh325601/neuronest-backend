import { Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { ReviewDto } from '@modules/reviews/shared/review.dto';
import { assertReviewChildAccess } from '@modules/reviews/shared/assert-review-child-access';

/** `review:write:class` also gates reading a child's reviews back. No pagination - bounded by business rule. */
@Injectable()
export class ListReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(childId: string, caller: AuthenticatedUser): Promise<ReviewDto[]> {
    await assertReviewChildAccess(this.prisma, childId, caller);

    const rows = await this.prisma.review.findMany({
      where: { childId },
      orderBy: [{ scheduledFor: 'desc' }, { id: 'desc' }],
    });
    return rows.map(ReviewDto.from);
  }
}
