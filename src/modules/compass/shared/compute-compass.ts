import { GoalStatus, QuickLogCategory, ReviewOutcome } from '@prisma/client';
import { COMPASS_DOMAINS, type CompassDomain, type CompassTrend } from './compass.dto';

const OBSERVATION_WINDOW_DAYS = 30;
const REVIEW_WINDOW_DAYS = 90;
const BASELINE_SCORE = 70;

/**
 * `OTHER` is deliberately unmapped — too broad to attribute to one domain without a
 * structured severity/valence field on QuickLog, which doesn't exist yet.
 */
const CATEGORY_TO_DOMAIN: Partial<Record<QuickLogCategory, CompassDomain>> = {
  SENSORY: 'BODY',
  MOOD: 'MIND',
  COMMUNICATION: 'SOCIAL',
  BEHAVIOUR: 'BELONGING',
};

const REVIEW_OUTCOME_DELTA: Record<ReviewOutcome, number> = {
  ACHIEVED: 10,
  CONTINUE: 0,
  ADJUST: -15,
  DISCONTINUED: -8,
};

export interface ComputeCompassInput {
  quickLogs: { category: QuickLogCategory; occurredAt: Date }[];
  goals: { id: string; status: GoalStatus }[];
  /** One row per GoalObservation, joined to its QuickLog's category. */
  goalObservationCategories: { goalId: string; category: QuickLogCategory }[];
  reviews: { goalId: string; outcome: ReviewOutcome | null; completedAt: Date | null }[];
  now?: Date;
}

export interface CompassDomainResult {
  domain: CompassDomain;
  score: number;
  trend: CompassTrend;
  observationCount: number;
  activeGoalCount: number;
  recentReviewOutcome: ReviewOutcome | null;
}

export interface ComputeCompassResult {
  domains: CompassDomainResult[];
  overallScore: number | null;
}

/**
 * Deterministic, non-AI scoring (NeuroNestle M3.1 — NEURONESTLE_PLAN.md §6). A placeholder
 * heuristic pending Vanshika's sign-off on the real clinical weighting, same documented
 * status as the strategy library's seed content and ADHD feedback's free-text dose field —
 * swap the constants/mapping here once she supplies real criteria; the response shape
 * (domain/score/trend) shouldn't need to change.
 *
 * A goal's domain is the most common domain among the quick logs linked to it as
 * observations (a goal with no mapped observations contributes to no domain's review
 * signal). Each domain's score starts at a neutral baseline and moves with every
 * domain-mapped review completed in the last 90 days.
 *
 * `now` is the "as of" date the whole computation is relative to — both window cutoffs
 * (30/90 days back) AND an upper bound (nothing after `now` counts). The upper bound matters
 * for the M3.2 Four-Circle Impact Report, which calls this twice with two different `now`
 * values (an earlier baseline, and today) to get a before/after comparison — without it, a
 * review or log that happened after the baseline date would leak into the baseline snapshot.
 */
export function computeCompass(input: ComputeCompassInput): ComputeCompassResult {
  const now = input.now ?? new Date();
  const observationCutoff = new Date(now);
  observationCutoff.setDate(observationCutoff.getDate() - OBSERVATION_WINDOW_DAYS);
  const reviewCutoff = new Date(now);
  reviewCutoff.setDate(reviewCutoff.getDate() - REVIEW_WINDOW_DAYS);

  const goalDomain = resolveGoalDomains(input.goalObservationCategories);

  const activeGoalsByDomain = new Map<CompassDomain, number>();
  for (const goal of input.goals) {
    if (goal.status !== GoalStatus.ACTIVE) continue;
    const domain = goalDomain.get(goal.id);
    if (!domain) continue;
    activeGoalsByDomain.set(domain, (activeGoalsByDomain.get(domain) ?? 0) + 1);
  }

  const observationCountByDomain = new Map<CompassDomain, number>();
  for (const log of input.quickLogs) {
    if (log.occurredAt < observationCutoff || log.occurredAt > now) continue;
    const domain = CATEGORY_TO_DOMAIN[log.category];
    if (!domain) continue;
    observationCountByDomain.set(domain, (observationCountByDomain.get(domain) ?? 0) + 1);
  }

  const reviewsByDomain = new Map<CompassDomain, { outcome: ReviewOutcome; completedAt: Date }[]>();
  for (const review of input.reviews) {
    if (!review.outcome || !review.completedAt) continue;
    if (review.completedAt < reviewCutoff || review.completedAt > now) continue;
    const domain = goalDomain.get(review.goalId);
    if (!domain) continue;
    const list = reviewsByDomain.get(domain) ?? [];
    list.push({ outcome: review.outcome, completedAt: review.completedAt });
    reviewsByDomain.set(domain, list);
  }

  const domains: CompassDomainResult[] = COMPASS_DOMAINS.map((domain) => {
    const domainReviews = (reviewsByDomain.get(domain) ?? []).sort(
      (a, b) => b.completedAt.getTime() - a.completedAt.getTime(),
    );
    const score = clampScore(
      domainReviews.reduce((total, review) => total + REVIEW_OUTCOME_DELTA[review.outcome], BASELINE_SCORE),
    );
    const observationCount = observationCountByDomain.get(domain) ?? 0;
    const hasData = domainReviews.length > 0 || observationCount > 0;

    return {
      domain,
      score,
      trend: hasData ? scoreToTrend(score) : 'NOT_ENOUGH_DATA',
      observationCount,
      activeGoalCount: activeGoalsByDomain.get(domain) ?? 0,
      recentReviewOutcome: domainReviews[0]?.outcome ?? null,
    };
  });

  const scoredDomains = domains.filter((d) => d.trend !== 'NOT_ENOUGH_DATA');
  const overallScore =
    scoredDomains.length > 0
      ? Math.round(scoredDomains.reduce((sum, d) => sum + d.score, 0) / scoredDomains.length)
      : null;

  return { domains, overallScore };
}

function resolveGoalDomains(
  goalObservationCategories: { goalId: string; category: QuickLogCategory }[],
): Map<string, CompassDomain> {
  const votesByGoal = new Map<string, Map<CompassDomain, number>>();
  for (const observation of goalObservationCategories) {
    const domain = CATEGORY_TO_DOMAIN[observation.category];
    if (!domain) continue;
    const votes = votesByGoal.get(observation.goalId) ?? new Map<CompassDomain, number>();
    votes.set(domain, (votes.get(domain) ?? 0) + 1);
    votesByGoal.set(observation.goalId, votes);
  }

  const goalDomain = new Map<string, CompassDomain>();
  for (const [goalId, votes] of votesByGoal) {
    let winner: CompassDomain | undefined;
    let winnerCount = 0;
    for (const [domain, count] of votes) {
      if (count > winnerCount) {
        winner = domain;
        winnerCount = count;
      }
    }
    if (winner) goalDomain.set(goalId, winner);
  }
  return goalDomain;
}

function clampScore(score: number): number {
  return Math.max(0, Math.min(100, score));
}

function scoreToTrend(score: number): CompassTrend {
  if (score >= 80) return 'IMPROVING';
  if (score >= 50) return 'STEADY';
  return 'NEEDS_ATTENTION';
}
