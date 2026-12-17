import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { GoalStatus, Role } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { UpdateGoalClassService } from './update-goal-class.service';

describe('UpdateGoalClassService', () => {
  const prisma = {
    child: { findUnique: jest.fn() },
    schoolUser: { findFirst: jest.fn() },
    teacherChildAssignment: { findUnique: jest.fn() },
    goal: { findUnique: jest.fn(), update: jest.fn() },
    strategy: { findFirst: jest.fn() },
  };
  let service: UpdateGoalClassService;

  const teacher: AuthenticatedUser = {
    id: 'teacher-1',
    email: 'teacher@example.com',
    role: Role.TEACHER_TA,
    status: 'ACTIVE' as never,
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [UpdateGoalClassService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(UpdateGoalClassService);
  });

  it('forbids a TEACHER_TA with no assignment to the child', async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', schoolId: 'school-1' });
    prisma.teacherChildAssignment.findUnique.mockResolvedValue(null);

    await expect(
      service.update('child-1', 'goal-1', teacher, { status: GoalStatus.ACHIEVED }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('404s when the goal does not belong to this child', async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', schoolId: 'school-1' });
    prisma.teacherChildAssignment.findUnique.mockResolvedValue({ id: 'assignment-1' });
    prisma.goal.findUnique.mockResolvedValue({ id: 'goal-1', childId: 'child-2' });

    await expect(
      service.update('child-1', 'goal-1', teacher, { status: GoalStatus.ACHIEVED }),
    ).rejects.toThrow(NotFoundException);
  });

  it('rejects an empty update', async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', schoolId: 'school-1' });
    prisma.teacherChildAssignment.findUnique.mockResolvedValue({ id: 'assignment-1' });
    prisma.goal.findUnique.mockResolvedValue({ id: 'goal-1', childId: 'child-1' });

    await expect(service.update('child-1', 'goal-1', teacher, {})).rejects.toThrow(BadRequestException);
  });

  it('updates the goal', async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', schoolId: 'school-1' });
    prisma.teacherChildAssignment.findUnique.mockResolvedValue({ id: 'assignment-1' });
    prisma.goal.findUnique.mockResolvedValue({ id: 'goal-1', childId: 'child-1' });
    prisma.goal.update.mockResolvedValue({
      id: 'goal-1',
      childId: 'child-1',
      createdById: 'teacher-1',
      strategyId: null,
      title: 'Goal',
      description: null,
      status: GoalStatus.ACHIEVED,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await service.update('child-1', 'goal-1', teacher, { status: GoalStatus.ACHIEVED });

    expect(result.status).toBe(GoalStatus.ACHIEVED);
  });
});
