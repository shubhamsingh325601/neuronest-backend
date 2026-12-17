import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { ListGoalsClassService } from './list-goals-class.service';

describe('ListGoalsClassService', () => {
  const prisma = {
    child: { findUnique: jest.fn() },
    schoolUser: { findFirst: jest.fn() },
    teacherChildAssignment: { findUnique: jest.fn() },
    goal: { findMany: jest.fn() },
  };
  let service: ListGoalsClassService;

  const teacher: AuthenticatedUser = {
    id: 'teacher-1',
    email: 'teacher@example.com',
    role: Role.TEACHER_TA,
    status: 'ACTIVE' as never,
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [ListGoalsClassService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(ListGoalsClassService);
  });

  it('404s when the child does not exist', async () => {
    prisma.child.findUnique.mockResolvedValue(null);

    await expect(service.list('child-1', teacher)).rejects.toThrow(NotFoundException);
  });

  it('forbids a TEACHER_TA with no assignment to the child', async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', schoolId: 'school-1' });
    prisma.teacherChildAssignment.findUnique.mockResolvedValue(null);

    await expect(service.list('child-1', teacher)).rejects.toThrow(ForbiddenException);
  });

  it('lists goals for an assigned child', async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', schoolId: 'school-1' });
    prisma.teacherChildAssignment.findUnique.mockResolvedValue({ id: 'assignment-1' });
    prisma.goal.findMany.mockResolvedValue([]);

    const result = await service.list('child-1', teacher);

    expect(prisma.goal.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { childId: 'child-1' } }),
    );
    expect(result).toEqual([]);
  });
});
