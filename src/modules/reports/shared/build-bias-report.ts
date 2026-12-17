import { BiasReportDto, BiasReportGroupDto } from './bias-report.dto';

const ABOVE_AVERAGE_RATIO = 1.25;
const BELOW_AVERAGE_RATIO = 0.75;

export interface BiasReportChildInput {
  gender: string | null;
  quickLogs: { id: string }[];
  goals: { id: string }[];
  reviews: { id: string }[];
}

const normalizeGroup = (gender: string | null): string => {
  const trimmed = gender?.trim();
  return trimmed ? trimmed : 'Not specified';
};

const round1 = (value: number): number => Math.round(value * 10) / 10;

/**
 * Groups a school's children by their recorded `gender` (the only demographic field this
 * schema has) and compares each group's support-activity rate against the school average
 * — see `BiasReportDto` for why this is a placeholder, not a clinical conclusion.
 */
export function buildBiasReport(schoolId: string, children: BiasReportChildInput[]): BiasReportDto {
  const byGroup = new Map<string, { childCount: number; quickLogs: number; goals: number; reviews: number }>();
  for (const child of children) {
    const group = normalizeGroup(child.gender);
    const agg = byGroup.get(group) ?? { childCount: 0, quickLogs: 0, goals: 0, reviews: 0 };
    agg.childCount += 1;
    agg.quickLogs += child.quickLogs.length;
    agg.goals += child.goals.length;
    agg.reviews += child.reviews.length;
    byGroup.set(group, agg);
  }

  const schoolActivityTotal = children.reduce(
    (sum, child) => sum + child.quickLogs.length + child.goals.length + child.reviews.length,
    0,
  );
  const schoolAvgActivityPerChild = children.length > 0 ? schoolActivityTotal / children.length : 0;

  const groups: BiasReportGroupDto[] = Array.from(byGroup.entries())
    .map(([group, agg]) => {
      const groupActivityPerChild = (agg.quickLogs + agg.goals + agg.reviews) / agg.childCount;

      let flag: BiasReportGroupDto['flag'] = 'TYPICAL';
      if (schoolAvgActivityPerChild > 0) {
        const ratio = groupActivityPerChild / schoolAvgActivityPerChild;
        if (ratio >= ABOVE_AVERAGE_RATIO) {
          flag = 'ABOVE_AVERAGE';
        } else if (ratio <= BELOW_AVERAGE_RATIO) {
          flag = 'BELOW_AVERAGE';
        }
      }

      return {
        group,
        childCount: agg.childCount,
        avgQuickLogsPerChild: round1(agg.quickLogs / agg.childCount),
        avgActiveGoalsPerChild: round1(agg.goals / agg.childCount),
        avgReviewsPerChild: round1(agg.reviews / agg.childCount),
        flag,
      };
    })
    .sort((a, b) => a.group.localeCompare(b.group));

  return { schoolId, generatedAt: new Date(), groups };
}
