import { buildLoadReportSchool } from './build-load-report';

describe('buildLoadReportSchool', () => {
  it('returns no rows when nobody is assigned', () => {
    const result = buildLoadReportSchool('school-1', [], [], [], []);
    expect(result.rows).toEqual([]);
  });

  it('groups assignments by teacher and sums each one\'s counts', () => {
    const assignments = [
      { teacherId: 'teacher-1', childId: 'child-1', teacherName: 'Ms Lee' },
      { teacherId: 'teacher-1', childId: 'child-2', teacherName: 'Ms Lee' },
      { teacherId: 'teacher-2', childId: 'child-3', teacherName: 'Mr Oye' },
    ];
    const activeGoals = [{ childId: 'child-1' }, { childId: 'child-1' }, { childId: 'child-3' }];
    const pendingReviews = [{ childId: 'child-2' }];
    const recentQuickLogs = [{ childId: 'child-1' }, { childId: 'child-2' }, { childId: 'child-3' }];

    const result = buildLoadReportSchool('school-1', assignments, activeGoals, pendingReviews, recentQuickLogs);

    const teacher1 = result.rows.find((r) => r.teacherId === 'teacher-1')!;
    const teacher2 = result.rows.find((r) => r.teacherId === 'teacher-2')!;
    expect(teacher1.assignedChildCount).toBe(2);
    expect(teacher1.activeGoalCount).toBe(2);
    expect(teacher1.pendingReviewCount).toBe(1);
    expect(teacher1.recentQuickLogCount).toBe(2);
    expect(teacher2.assignedChildCount).toBe(1);
    expect(teacher2.activeGoalCount).toBe(1);
  });

  it('counts a child only once per teacher even with duplicate assignment rows', () => {
    const assignments = [
      { teacherId: 'teacher-1', childId: 'child-1', teacherName: 'Ms Lee' },
      { teacherId: 'teacher-1', childId: 'child-1', teacherName: 'Ms Lee' },
    ];

    const result = buildLoadReportSchool('school-1', assignments, [], [], []);

    expect(result.rows[0].assignedChildCount).toBe(1);
  });

  it('orders teachers by assigned child count, descending', () => {
    const assignments = [
      { teacherId: 'teacher-1', childId: 'child-1', teacherName: 'Ms Lee' },
      { teacherId: 'teacher-2', childId: 'child-2', teacherName: 'Mr Oye' },
      { teacherId: 'teacher-2', childId: 'child-3', teacherName: 'Mr Oye' },
    ];

    const result = buildLoadReportSchool('school-1', assignments, [], [], []);

    expect(result.rows[0].teacherId).toBe('teacher-2');
  });
});
