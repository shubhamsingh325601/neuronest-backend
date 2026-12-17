import type { Prisma } from '@prisma/client';

export const REVIEW_CYCLE_DAYS = 14;

/**
 * Schedules the next 2-week review for a goal (NeuroNestle M2.2 — NEURONESTLE_PLAN.md §6).
 * Called by the goals module when a Goal is created, and by `CompleteReviewService` when a
 * review's outcome keeps the goal going (CONTINUE/ADJUST) — never for ACHIEVED/DISCONTINUED,
 * which end the cycle instead. Takes a transaction client so the review row commits
 * atomically with whatever created or completed the review it follows.
 */
export async function scheduleNextReview(
  prisma: Prisma.TransactionClient,
  params: { childId: string; goalId: string; from: Date },
): Promise<void> {
  const scheduledFor = new Date(params.from);
  scheduledFor.setDate(scheduledFor.getDate() + REVIEW_CYCLE_DAYS);
  await prisma.review.create({
    data: { childId: params.childId, goalId: params.goalId, scheduledFor },
  });
}
