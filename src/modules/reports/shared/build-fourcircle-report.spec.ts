import { GoalStatus, QuickLogCategory, ReviewOutcome } from '@prisma/client';
import { buildFourCircleReport } from './build-fourcircle-report';

const NOW = new Date('2026-06-01T00:00:00.000Z');
const daysAgo = (days: number): Date => new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000);

describe('buildFourCircleReport', () => {
  it('has a null baseline and NEUTRAL impact for every domain with no activity at all', () => {
    const result = buildFourCircleReport({
      childId: 'child-1',
      childName: 'Alex',
      quickLogs: [],
      goals: [],
      goalObservationCategories: [],
      reviews: [],
      now: NOW,
    });

    expect(result.baselineAsOf).toBeNull();
    expect(result.domains.every((d) => d.impact === 'NEUTRAL' && d.delta === 0)).toBe(true);
  });

  it('reports POSITIVE impact when a domain improved between the baseline and now', () => {
    const result = buildFourCircleReport({
      childId: 'child-1',
      childName: 'Alex',
      quickLogs: [],
      goals: [{ id: 'goal-1', status: GoalStatus.ACTIVE }],
      goalObservationCategories: [{ goalId: 'goal-1', category: QuickLogCategory.SENSORY }],
      reviews: [
        // Early ADJUST (will land in the baseline window), later ACHIEVED (only in "now"'s window).
        { goalId: 'goal-1', outcome: ReviewOutcome.ADJUST, completedAt: daysAgo(80) },
        { goalId: 'goal-1', outcome: ReviewOutcome.ACHIEVED, completedAt: daysAgo(5) },
      ],
      now: NOW,
    });

    const body = result.domains.find((d) => d.domain === 'BODY')!;
    expect(result.baselineAsOf).not.toBeNull();
    expect(body.baseline.score).toBeLessThan(body.current.score);
    expect(body.delta).toBeGreaterThan(0);
    expect(body.impact).toBe('POSITIVE');
  });

  it("excludes a baseline-window review that's after the baseline date from the baseline snapshot", () => {
    const result = buildFourCircleReport({
      childId: 'child-1',
      childName: 'Alex',
      quickLogs: [{ category: QuickLogCategory.MOOD, occurredAt: daysAgo(100) }], // sets an early activity start
      goals: [{ id: 'goal-1', status: GoalStatus.ACTIVE }],
      goalObservationCategories: [{ goalId: 'goal-1', category: QuickLogCategory.MOOD }],
      // Completed close to `now`, well after the midpoint between day-100 and `now`.
      reviews: [{ goalId: 'goal-1', outcome: ReviewOutcome.ACHIEVED, completedAt: daysAgo(1) }],
      now: NOW,
    });

    const mind = result.domains.find((d) => d.domain === 'MIND')!;
    expect(mind.baseline.recentReviewOutcome).toBeNull();
    expect(mind.current.recentReviewOutcome).toBe('ACHIEVED');
  });
});
