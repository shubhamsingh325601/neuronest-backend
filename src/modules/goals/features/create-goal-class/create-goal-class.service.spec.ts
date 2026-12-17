import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { CreateGoalClassService } from './create-goal-class.service';

describe('CreateGoalClassService', () => {
  const prisma = {
    child: { findUnique: jest.fn() },
    schoolUser: { findFirst: jest.fn() },
    teacherChildAssignment: { findUnique: jest.fn() },
    strategy: { findFirst: jest.fn() },
    goal: { create: jest.fn() },
  };
  let service: CreateGoalClassService;

  const teacher: AuthenticatedUser = {
    id: 'teacher-1',
    email: 'teacher@example.com',
    role: Role.TEACHER_TA,
    status: 'ACTIVE' as never,
  };
  const dto = { title: 'Leave calmly during fire drills' };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [CreateGoalClassService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(CreateGoalClassService);
  });

  it('404s when the child does not exist', async () => {
    prisma.child.findUnique.mockResolvedValue(null);

    await expect(service.create('child-1', teacher, dto)).rejects.toThrow(NotFoundException);
  });

  it('forbids a TEACHER_TA with no assignment to the child', async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', schoolId: 'school-1' });
    prisma.teacherChildAssignment.findUnique.mockResolvedValue(null);

    await expect(service.create('child-1', teacher, dto)).rejects.toThrow(ForbiddenException);
  });

  it('creates the goal when the teacher is assigned to the child', async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', schoolId: 'school-1' });
    prisma.teacherChildAssignment.findUnique.mockResolvedValue({ id: 'assignment-1' });
    const created = {
      id: 'goal-1',
      childId: 'child-1',
      createdById: 'teacher-1',
      strategyId: null,
      title: dto.title,
      description: null,
      status: 'ACTIVE',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    prisma.goal.create.mockResolvedValue(created);

    const result = await service.create('child-1', teacher, dto);

    expect(prisma.goal.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ childId: 'child-1', createdById: 'teacher-1', title: dto.title }),
    });
    expect(result.id).toBe('goal-1');
  });
});
