import { Module } from '@nestjs/common';
import { ListReviewsController } from './features/list-reviews/list-reviews.controller';
import { ListReviewsService } from './features/list-reviews/list-reviews.service';
import { CompleteReviewController } from './features/complete-review/complete-review.controller';
import { CompleteReviewService } from './features/complete-review/complete-review.service';

/**
 * 2-week reviews (NeuroNestle M2.2 — NEURONESTLE_PLAN.md §6). Single `review:write:class`
 * permission shared by PARENT/SENCO_ADMIN/PRACTICE_LEAD/TEACHER_TA, under
 * `/v1/children/:childId/reviews`.
 */
@Module({
  controllers: [ListReviewsController, CompleteReviewController],
  providers: [ListReviewsService, CompleteReviewService],
})
export class ReviewsModule {}
