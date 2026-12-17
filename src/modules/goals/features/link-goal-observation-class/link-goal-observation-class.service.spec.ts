import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { LinkGoalObservationClassService } from './link-goal-observation-class.service';

describe('LinkGoalObservationClassService', () => {
  const prisma = {
    child: { findUnique: jest.fn() },
    schoolUser: { findFirst: jest.fn() },
    teacherChildAssignment: { findUnique: jest.fn() },
    goal: { findUnique: jest.fn() },
    quickLog: { findUnique: jest.fn() },
    goalObservation: { findUnique: jest.fn(), create: jest.fn() },
  };
  let service: LinkGoalObservationClassService;

  const teacher: AuthenticatedUser = {
    id: 'teacher-1',
    email: 'teacher@example.com',
    role: Role.TEACHER_TA,
    status: 'ACTIVE' as never,
  };
  const dto = { quickLogId: 'log-1' };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [LinkGoalObservationClassService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(LinkGoalObservationClassService);
  });

  it('forbids a TEACHER_TA with no assignment to the child', async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', schoolId: 'school-1' });
    prisma.teacherChildAssignment.findUnique.mockResolvedValue(null);

    await expect(service.link('child-1', 'goal-1', teacher, dto)).rejects.toThrow(ForbiddenException);
  });

  it('404s when the goal does not belong to this child', async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', schoolId: 'school-1' });
    prisma.teacherChildAssignment.findUnique.mockResolvedValue({ id: 'assignment-1' });
    prisma.goal.findUnique.mockResolvedValue({ id: 'goal-1', childId: 'child-2' });

    await expect(service.link('child-1', 'goal-1', teacher, dto)).rejects.toThrow(NotFoundException);
  });

  it('rejects a duplicate link', async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', schoolId: 'school-1' });
    prisma.teacherChildAssignment.findUnique.mockResolvedValue({ id: 'assignment-1' });
    prisma.goal.findUnique.mockResolvedValue({ id: 'goal-1', childId: 'child-1' });
    prisma.quickLog.findUnique.mockResolvedValue({ id: 'log-1', childId: 'child-1' });
    prisma.goalObservation.findUnique.mockResolvedValue({ id: 'existing' });

    await expect(service.link('child-1', 'goal-1', teacher, dto)).rejects.toThrow(ConflictException);
  });

  it('links the observation', async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', schoolId: 'school-1' });
    prisma.teacherChildAssignment.findUnique.mockResolvedValue({ id: 'assignment-1' });
    prisma.goal.findUnique.mockResolvedValue({ id: 'goal-1', childId: 'child-1' });
    prisma.quickLog.findUnique.mockResolvedValue({ id: 'log-1', childId: 'child-1' });
    prisma.goalObservation.findUnique.mockResolvedValue(null);
    prisma.goalObservation.create.mockResolvedValue({
      id: 'obs-1',
      goalId: 'goal-1',
      quickLogId: 'log-1',
      linkedById: 'teacher-1',
      createdAt: new Date(),
    });

    const result = await service.link('child-1', 'goal-1', teacher, dto);

    expect(result.id).toBe('obs-1');
  });
});
