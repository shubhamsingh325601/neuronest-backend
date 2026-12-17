import { GoalStatus, QuickLogCategory, ReviewOutcome } from '@prisma/client';
import { computeCompass, type ComputeCompassInput } from '@modules/compass/shared/compute-compass';
import { FourCircleDomainDto, FourCircleReportDto } from './fourcircle-report.dto';

const POSITIVE_DELTA_THRESHOLD = 5;
const NEGATIVE_DELTA_THRESHOLD = -5;

export interface FourCircleReportInput {
  childId: string;
  childName: string;
  quickLogs: { category: QuickLogCategory; occurredAt: Date }[];
  goals: { id: string; status: GoalStatus }[];
  goalObservationCategories: { goalId: string; category: QuickLogCategory }[];
  reviews: { goalId: string; outcome: ReviewOutcome | null; completedAt: Date | null }[];
  now?: Date;
}

/**
 * Reuses `computeCompass` twice — once "as of" the midpoint between the child's earliest
 * recorded activity and now (the baseline), once "as of" now (current) — rather than a
 * second scoring model, so the two reports can never silently disagree. See `compute-compass.ts`
 * for why `computeCompass` excludes anything after its `now` (needed for the baseline call
 * to be a true snapshot of that earlier point in time).
 */
export function buildFourCircleReport(input: FourCircleReportInput): FourCircleReportDto {
  const now = input.now ?? new Date();

  const activityTimestamps: Date[] = [
    ...input.quickLogs.map((log) => log.occurredAt),
    ...input.reviews.filter((review) => review.completedAt !== null).map((review) => review.completedAt as Date),
  ].filter((timestamp) => timestamp <= now);

  let baselineAsOf: Date | null = null;
  if (activityTimestamps.length > 0) {
    const earliest = activityTimestamps.reduce((min, t) => (t < min ? t : min), activityTimestamps[0]);
    baselineAsOf = new Date(earliest.getTime() + (now.getTime() - earliest.getTime()) / 2);
  }

  const computeInput: Omit<ComputeCompassInput, 'now'> = {
    quickLogs: input.quickLogs,
    goals: input.goals,
    goalObservationCategories: input.goalObservationCategories,
    reviews: input.reviews,
  };

  const current = computeCompass({ ...computeInput, now });
  const baseline = baselineAsOf ? computeCompass({ ...computeInput, now: baselineAsOf }) : current;

  const domains: FourCircleDomainDto[] = current.domains.map((currentDomain, index) => {
    const baselineDomain = baseline.domains[index];
    const hasBoth = currentDomain.trend !== 'NOT_ENOUGH_DATA' && baselineDomain.trend !== 'NOT_ENOUGH_DATA';
    const delta = hasBoth ? currentDomain.score - baselineDomain.score : 0;

    let impact: FourCircleDomainDto['impact'] = 'NEUTRAL';
    if (hasBoth) {
      if (delta >= POSITIVE_DELTA_THRESHOLD) impact = 'POSITIVE';
      else if (delta <= NEGATIVE_DELTA_THRESHOLD) impact = 'NEGATIVE';
    }

    return { domain: currentDomain.domain, baseline: baselineDomain, current: currentDomain, delta, impact };
  });

  return {
    childId: input.childId,
    childName: input.childName,
    generatedAt: now,
    baselineAsOf,
    domains,
  };
}
