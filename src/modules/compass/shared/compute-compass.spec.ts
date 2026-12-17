import { GoalStatus, QuickLogCategory, ReviewOutcome } from '@prisma/client';
import { computeCompass } from './compute-compass';

const NOW = new Date('2026-06-01T00:00:00.000Z');
const daysAgo = (days: number): Date => new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000);

describe('computeCompass', () => {
  it('returns NOT_ENOUGH_DATA for every domain and a null overall score with no data', () => {
    const result = computeCompass({
      quickLogs: [],
      goals: [],
      goalObservationCategories: [],
      reviews: [],
      now: NOW,
    });

    expect(result.domains).toHaveLength(4);
    expect(result.domains.every((d) => d.trend === 'NOT_ENOUGH_DATA')).toBe(true);
    expect(result.domains.every((d) => d.score === 70)).toBe(true);
    expect(result.overallScore).toBeNull();
  });

  it('counts recent quick logs by their mapped domain and ignores OTHER', () => {
    const result = computeCompass({
      quickLogs: [
        { category: QuickLogCategory.SENSORY, occurredAt: daysAgo(5) },
        { category: QuickLogCategory.SENSORY, occurredAt: daysAgo(10) },
        { category: QuickLogCategory.MOOD, occurredAt: daysAgo(1) },
        { category: QuickLogCategory.OTHER, occurredAt: daysAgo(1) },
        { category: QuickLogCategory.SENSORY, occurredAt: daysAgo(45) }, // outside the 30-day window
      ],
      goals: [],
      goalObservationCategories: [],
      reviews: [],
      now: NOW,
    });

    const body = result.domains.find((d) => d.domain === 'BODY')!;
    const mind = result.domains.find((d) => d.domain === 'MIND')!;
    expect(body.observationCount).toBe(2);
    expect(body.trend).toBe('STEADY'); // baseline score, but has data
    expect(mind.observationCount).toBe(1);
  });

  it("maps a goal to its linked observations' majority domain and scores it from reviews", () => {
    const result = computeCompass({
      quickLogs: [],
      goals: [{ id: 'goal-1', status: GoalStatus.ACTIVE }],
      goalObservationCategories: [
        { goalId: 'goal-1', category: QuickLogCategory.SENSORY },
        { goalId: 'goal-1', category: QuickLogCategory.SENSORY },
        { goalId: 'goal-1', category: QuickLogCategory.MOOD },
      ],
      reviews: [{ goalId: 'goal-1', outcome: ReviewOutcome.ACHIEVED, completedAt: daysAgo(3) }],
      now: NOW,
    });

    const body = result.domains.find((d) => d.domain === 'BODY')!;
    expect(body.activeGoalCount).toBe(1);
    expect(body.recentReviewOutcome).toBe('ACHIEVED');
    expect(body.score).toBe(80);
    expect(body.trend).toBe('IMPROVING');
  });

  it('lowers the score for ADJUST and DISCONTINUED outcomes, clamped to [0, 100]', () => {
    const result = computeCompass({
      quickLogs: [],
      goals: [{ id: 'goal-1', status: GoalStatus.ACTIVE }],
      goalObservationCategories: [{ goalId: 'goal-1', category: QuickLogCategory.BEHAVIOUR }],
      reviews: [
        { goalId: 'goal-1', outcome: ReviewOutcome.ADJUST, completedAt: daysAgo(5) },
        { goalId: 'goal-1', outcome: ReviewOutcome.ADJUST, completedAt: daysAgo(20) },
        { goalId: 'goal-1', outcome: ReviewOutcome.DISCONTINUED, completedAt: daysAgo(40) },
      ],
      now: NOW,
    });

    const belonging = result.domains.find((d) => d.domain === 'BELONGING')!;
    expect(belonging.score).toBe(70 - 15 - 15 - 8); // 32
    expect(belonging.trend).toBe('NEEDS_ATTENTION');
    expect(belonging.recentReviewOutcome).toBe('ADJUST'); // most recently completed
  });

  it('ignores quick logs and reviews that happen after `now` (the baseline-reuse case)', () => {
    const result = computeCompass({
      quickLogs: [{ category: QuickLogCategory.SENSORY, occurredAt: daysAgo(-5) }], // 5 days after `now`
      goals: [{ id: 'goal-1', status: GoalStatus.ACTIVE }],
      goalObservationCategories: [{ goalId: 'goal-1', category: QuickLogCategory.MOOD }],
      reviews: [{ goalId: 'goal-1', outcome: ReviewOutcome.ACHIEVED, completedAt: daysAgo(-2) }], // 2 days after `now`
      now: NOW,
    });

    const body = result.domains.find((d) => d.domain === 'BODY')!;
    const mind = result.domains.find((d) => d.domain === 'MIND')!;
    expect(body.observationCount).toBe(0);
    expect(mind.trend).toBe('NOT_ENOUGH_DATA');
    expect(mind.recentReviewOutcome).toBeNull();
  });

  it('ignores reviews completed outside the 90-day window', () => {
    const result = computeCompass({
      quickLogs: [],
      goals: [{ id: 'goal-1', status: GoalStatus.ACTIVE }],
      goalObservationCategories: [{ goalId: 'goal-1', category: QuickLogCategory.COMMUNICATION }],
      reviews: [{ goalId: 'goal-1', outcome: ReviewOutcome.ACHIEVED, completedAt: daysAgo(120) }],
      now: NOW,
    });

    const social = result.domains.find((d) => d.domain === 'SOCIAL')!;
    expect(social.trend).toBe('NOT_ENOUGH_DATA');
    expect(social.recentReviewOutcome).toBeNull();
  });

  it('averages only the domains that have enough data into the overall score', () => {
    const result = computeCompass({
      quickLogs: [{ category: QuickLogCategory.SENSORY, occurredAt: daysAgo(1) }],
      goals: [{ id: 'goal-1', status: GoalStatus.ACTIVE }],
      goalObservationCategories: [{ goalId: 'goal-1', category: QuickLogCategory.MOOD }],
      reviews: [{ goalId: 'goal-1', outcome: ReviewOutcome.ACHIEVED, completedAt: daysAgo(2) }],
      now: NOW,
    });

    // BODY has an observation (score 70), MIND has the achieved review (score 80);
    // SOCIAL and BELONGING have no data at all.
    expect(result.overallScore).toBe(75);
  });
});
