import { LoadReportDto, LoadReportRowDto } from './load-report.dto';

/**
 * Groups a school's `TeacherChildAssignment` rows by teacher and sums each teacher's
 * assigned children's active goals, pending reviews, and recent quick logs — a proxy for
 * monitoring load, not a clinical measure.
 */
export function buildLoadReportSchool(
  schoolId: string,
  assignments: { teacherId: string; childId: string; teacherName: string }[],
  activeGoals: { childId: string }[],
  pendingReviews: { childId: string }[],
  recentQuickLogs: { childId: string }[],
): LoadReportDto {
  const childIdsByTeacher = new Map<string, Set<string>>();
  const nameByTeacher = new Map<string, string>();
  for (const assignment of assignments) {
    nameByTeacher.set(assignment.teacherId, assignment.teacherName);
    const childIds = childIdsByTeacher.get(assignment.teacherId) ?? new Set<string>();
    childIds.add(assignment.childId);
    childIdsByTeacher.set(assignment.teacherId, childIds);
  }

  const countWithin = (childIds: Set<string>, rows: { childId: string }[]): number =>
    rows.filter((row) => childIds.has(row.childId)).length;

  const rows: LoadReportRowDto[] = Array.from(childIdsByTeacher.entries())
    .map(([teacherId, childIds]) => ({
      teacherId,
      teacherName: nameByTeacher.get(teacherId) ?? 'Unknown',
      assignedChildCount: childIds.size,
      activeGoalCount: countWithin(childIds, activeGoals),
      pendingReviewCount: countWithin(childIds, pendingReviews),
      recentQuickLogCount: countWithin(childIds, recentQuickLogs),
    }))
    .sort((a, b) => b.assignedChildCount - a.assignedChildCount);

  return { schoolId, generatedAt: new Date(), rows };
}
