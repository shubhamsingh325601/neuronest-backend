import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { GoalStatus, ReviewOutcome } from '@prisma/client';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { ReviewDto } from '@modules/reviews/shared/review.dto';
import { assertReviewChildAccess } from '@modules/reviews/shared/assert-review-child-access';
import { scheduleNextReview } from '@modules/reviews/shared/schedule-next-review';
import { CompleteReviewDto } from './dto/complete-review.dto';

/** `ReviewOutcome` values that end the goal's review cycle, mapped to the matching `GoalStatus`. */
const GOAL_ENDING_STATUS: Partial<Record<ReviewOutcome, GoalStatus>> = {
  [ReviewOutcome.ACHIEVED]: GoalStatus.ACHIEVED,
  [ReviewOutcome.DISCONTINUED]: GoalStatus.DISCONTINUED,
};

/**
 * `review:write:class` — completes a pending 2-week review (NeuroNestle M2.2). CONTINUE/ADJUST
 * schedule the next review 14 days out; ACHIEVED/DISCONTINUED end the cycle and carry the same
 * status onto the review's Goal instead (the `GoalStatus`/`ReviewOutcome` enum values for those
 * two match on purpose).
 */
@Injectable()
export class CompleteReviewService {
  constructor(private readonly prisma: PrismaService) {}

  async complete(
    childId: string,
    reviewId: string,
    caller: AuthenticatedUser,
    dto: CompleteReviewDto,
  ): Promise<ReviewDto> {
    await assertReviewChildAccess(this.prisma, childId, caller);

    const review = await this.prisma.review.findUnique({ where: { id: reviewId } });
    if (!review || review.childId !== childId) {
      throw new NotFoundException({ code: 'REVIEW_NOT_FOUND', message: 'No review with that id for this child.' });
    }
    if (review.completedAt) {
      throw new ConflictException({ code: 'REVIEW_ALREADY_COMPLETED', message: 'This review was already completed.' });
    }

    const completedAt = new Date();
    const updated = await this.prisma.$transaction(async (tx) => {
      const row = await tx.review.update({
        where: { id: reviewId },
        data: { completedAt, outcome: dto.outcome, notes: dto.notes?.trim() || null, reviewedById: caller.id },
      });

      const goalStatus = GOAL_ENDING_STATUS[dto.outcome];
      if (goalStatus) {
        await tx.goal.update({ where: { id: review.goalId }, data: { status: goalStatus } });
      } else {
        await scheduleNextReview(tx, { childId, goalId: review.goalId, from: completedAt });
      }

      return row;
    });

    return ReviewDto.from(updated);
  }
}
