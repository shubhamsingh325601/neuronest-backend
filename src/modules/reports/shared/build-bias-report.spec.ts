import { buildBiasReport } from './build-bias-report';

describe('buildBiasReport', () => {
  it('returns no groups for a school with no children', () => {
    const result = buildBiasReport('school-1', []);
    expect(result.groups).toEqual([]);
  });

  it('groups children by gender, defaulting blank/null to "Not specified"', () => {
    const result = buildBiasReport('school-1', [
      { gender: 'Girl', quickLogs: [{ id: '1' }], goals: [], reviews: [] },
      { gender: '  ', quickLogs: [], goals: [], reviews: [] },
      { gender: null, quickLogs: [], goals: [], reviews: [] },
    ]);

    const groupNames = result.groups.map((g) => g.group).sort();
    expect(groupNames).toEqual(['Girl', 'Not specified']);
    expect(result.groups.find((g) => g.group === 'Not specified')!.childCount).toBe(2);
  });

  it('flags a group ABOVE_AVERAGE when its activity rate is 25%+ above the school average', () => {
    const result = buildBiasReport('school-1', [
      { gender: 'Boy', quickLogs: [{ id: '1' }, { id: '2' }, { id: '3' }, { id: '4' }], goals: [], reviews: [] },
      { gender: 'Girl', quickLogs: [], goals: [], reviews: [] },
    ]);

    const boy = result.groups.find((g) => g.group === 'Boy')!;
    const girl = result.groups.find((g) => g.group === 'Girl')!;
    expect(boy.flag).toBe('ABOVE_AVERAGE');
    expect(girl.flag).toBe('BELOW_AVERAGE');
  });

  it('flags every group TYPICAL when activity is even', () => {
    const result = buildBiasReport('school-1', [
      { gender: 'Boy', quickLogs: [{ id: '1' }], goals: [], reviews: [] },
      { gender: 'Girl', quickLogs: [{ id: '2' }], goals: [], reviews: [] },
    ]);

    expect(result.groups.every((g) => g.flag === 'TYPICAL')).toBe(true);
  });

  it('computes rounded per-child averages', () => {
    const result = buildBiasReport('school-1', [
      { gender: 'Boy', quickLogs: [{ id: '1' }, { id: '2' }], goals: [{ id: 'g1' }], reviews: [] },
      { gender: 'Boy', quickLogs: [{ id: '3' }], goals: [], reviews: [{ id: 'r1' }] },
    ]);

    const boy = result.groups[0];
    expect(boy.avgQuickLogsPerChild).toBe(1.5);
    expect(boy.avgActiveGoalsPerChild).toBe(0.5);
    expect(boy.avgReviewsPerChild).toBe(0.5);
  });
});
