import { buildTtsReport } from './build-tts-report';

const daysEarlier = (base: Date, days: number): Date => new Date(base.getTime() - days * 86_400_000);

describe('buildTtsReport', () => {
  it('returns nulls and zero unmeasurable when there are no goals', () => {
    const result = buildTtsReport('school-1', []);
    expect(result.averageDays).toBeNull();
    expect(result.medianDays).toBeNull();
    expect(result.unmeasurableGoalCount).toBe(0);
    expect(result.goals).toEqual([]);
  });

  it('counts a goal with no linked observation as unmeasurable, not zero days', () => {
    const createdAt = new Date('2026-06-01T00:00:00.000Z');
    const result = buildTtsReport('school-1', [
      { id: 'goal-1', childId: 'child-1', title: 'Goal', createdAt, observations: [] },
    ]);

    expect(result.unmeasurableGoalCount).toBe(1);
    expect(result.goals).toEqual([]);
    expect(result.averageDays).toBeNull();
  });

  it('computes days from the earliest linked observation to goal creation', () => {
    const createdAt = new Date('2026-06-10T00:00:00.000Z');
    const result = buildTtsReport('school-1', [
      {
        id: 'goal-1',
        childId: 'child-1',
        title: 'Goal',
        createdAt,
        observations: [
          { quickLog: { occurredAt: daysEarlier(createdAt, 3) } },
          { quickLog: { occurredAt: daysEarlier(createdAt, 7) } }, // earliest
        ],
      },
    ]);

    expect(result.goals[0].daysFromObservationToGoal).toBe(7);
    expect(result.averageDays).toBe(7);
    expect(result.medianDays).toBe(7);
  });

  it('averages and medians across multiple measurable goals', () => {
    const createdAt = new Date('2026-06-10T00:00:00.000Z');
    const result = buildTtsReport('school-1', [
      { id: 'g1', childId: 'c1', title: 'A', createdAt, observations: [{ quickLog: { occurredAt: daysEarlier(createdAt, 2) } }] },
      { id: 'g2', childId: 'c1', title: 'B', createdAt, observations: [{ quickLog: { occurredAt: daysEarlier(createdAt, 4) } }] },
      { id: 'g3', childId: 'c2', title: 'C', createdAt, observations: [{ quickLog: { occurredAt: daysEarlier(createdAt, 9) } }] },
    ]);

    expect(result.averageDays).toBe(5); // (2+4+9)/3 = 5
    expect(result.medianDays).toBe(4);
  });
});
