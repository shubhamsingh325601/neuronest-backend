import { TtsReportDto, TtsReportGoalDto } from './tts-report.dto';

const DAY_MS = 86_400_000;

export interface TtsReportGoalInput {
  id: string;
  childId: string;
  title: string;
  createdAt: Date;
  observations: { quickLog: { occurredAt: Date } }[];
}

const median = (sortedAscending: number[]): number => {
  const mid = Math.floor(sortedAscending.length / 2);
  if (sortedAscending.length % 2 !== 0) {
    return sortedAscending[mid];
  }
  return Math.round(((sortedAscending[mid - 1] + sortedAscending[mid]) / 2) * 10) / 10;
};

/**
 * How long each goal took to create from its earliest linked quick-log observation. A goal
 * with no linked observation can't be measured this way (see `GoalObservation` — link-only,
 * not every goal gets one) and is counted separately rather than silently skewing the average.
 */
export function buildTtsReport(schoolId: string, goals: TtsReportGoalInput[]): TtsReportDto {
  const measurable: TtsReportGoalDto[] = [];
  let unmeasurableGoalCount = 0;

  for (const goal of goals) {
    if (goal.observations.length === 0) {
      unmeasurableGoalCount += 1;
      continue;
    }
    const earliestObservation = goal.observations.reduce(
      (earliest, observation) => (observation.quickLog.occurredAt < earliest ? observation.quickLog.occurredAt : earliest),
      goal.observations[0].quickLog.occurredAt,
    );
    const daysFromObservationToGoal = Math.max(
      0,
      Math.round((goal.createdAt.getTime() - earliestObservation.getTime()) / DAY_MS),
    );
    measurable.push({ goalId: goal.id, childId: goal.childId, title: goal.title, daysFromObservationToGoal });
  }

  const sortedDays = measurable.map((g) => g.daysFromObservationToGoal).sort((a, b) => a - b);
  const averageDays =
    sortedDays.length > 0 ? Math.round((sortedDays.reduce((sum, d) => sum + d, 0) / sortedDays.length) * 10) / 10 : null;
  const medianDays = sortedDays.length > 0 ? median(sortedDays) : null;

  return { schoolId, generatedAt: new Date(), averageDays, medianDays, unmeasurableGoalCount, goals: measurable };
}
