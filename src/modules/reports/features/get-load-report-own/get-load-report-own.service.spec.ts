import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { GetLoadReportOwnService } from './get-load-report-own.service';

describe('GetLoadReportOwnService', () => {
  const prisma = {
    user: { findUniqueOrThrow: jest.fn() },
    teacherChildAssignment: { findMany: jest.fn() },
    goal: { count: jest.fn() },
    review: { count: jest.fn() },
    quickLog: { count: jest.fn() },
  };
  let service: GetLoadReportOwnService;

  const teacher: AuthenticatedUser = {
    id: 'teacher-1',
    email: 'teacher@example.com',
    role: Role.TEACHER_TA,
    status: 'ACTIVE' as never,
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [GetLoadReportOwnService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(GetLoadReportOwnService);
  });

  it('returns a single zeroed row when the caller has no assigned children', async () => {
    prisma.user.findUniqueOrThrow.mockResolvedValue({ name: 'Ms Lee' });
    prisma.teacherChildAssignment.findMany.mockResolvedValue([]);

    const result = await service.get(teacher);

    expect(result.rows).toEqual([
      { teacherId: 'teacher-1', teacherName: 'Ms Lee', assignedChildCount: 0, activeGoalCount: 0, pendingReviewCount: 0, recentQuickLogCount: 0 },
    ]);
    expect(prisma.goal.count).not.toHaveBeenCalled();
  });

  it("aggregates the caller's assigned children's counts into one row", async () => {
    prisma.user.findUniqueOrThrow.mockResolvedValue({ name: 'Ms Lee' });
    prisma.teacherChildAssignment.findMany.mockResolvedValue([{ childId: 'child-1' }, { childId: 'child-2' }]);
    prisma.goal.count.mockResolvedValue(3);
    prisma.review.count.mockResolvedValue(1);
    prisma.quickLog.count.mockResolvedValue(5);

    const result = await service.get(teacher);

    expect(result.rows[0]).toEqual({
      teacherId: 'teacher-1',
      teacherName: 'Ms Lee',
      assignedChildCount: 2,
      activeGoalCount: 3,
      pendingReviewCount: 1,
      recentQuickLogCount: 5,
    });
    expect(prisma.goal.count).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ childId: { in: ['child-1', 'child-2'] } }) }),
    );
  });
});
