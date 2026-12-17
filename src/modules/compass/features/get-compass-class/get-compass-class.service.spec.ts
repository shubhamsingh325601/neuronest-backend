import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { GetCompassClassService } from './get-compass-class.service';

describe('GetCompassClassService', () => {
  const prisma = {
    child: { findUnique: jest.fn() },
    schoolUser: { findFirst: jest.fn() },
    teacherChildAssignment: { findUnique: jest.fn() },
    quickLog: { findMany: jest.fn() },
    goal: { findMany: jest.fn() },
    review: { findMany: jest.fn() },
    goalObservation: { findMany: jest.fn() },
  };
  let service: GetCompassClassService;

  const teacher: AuthenticatedUser = {
    id: 'teacher-1',
    email: 'teacher@example.com',
    role: Role.TEACHER_TA,
    status: 'ACTIVE' as never,
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [GetCompassClassService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(GetCompassClassService);
  });

  it('404s when the child does not exist', async () => {
    prisma.child.findUnique.mockResolvedValue(null);

    await expect(service.get('child-1', teacher)).rejects.toThrow(NotFoundException);
  });

  it('forbids a TEACHER_TA with no assignment to the child', async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', schoolId: 'school-1' });
    prisma.teacherChildAssignment.findUnique.mockResolvedValue(null);

    await expect(service.get('child-1', teacher)).rejects.toThrow(ForbiddenException);
  });

  it('builds Compass for an assigned child', async () => {
    prisma.child.findUnique
      .mockResolvedValueOnce({ id: 'child-1', schoolId: 'school-1' })
      .mockResolvedValueOnce({ id: 'child-1', name: 'Alex' });
    prisma.teacherChildAssignment.findUnique.mockResolvedValue({ id: 'assignment-1' });
    prisma.quickLog.findMany.mockResolvedValue([]);
    prisma.goal.findMany.mockResolvedValue([]);
    prisma.review.findMany.mockResolvedValue([]);
    prisma.goalObservation.findMany.mockResolvedValue([]);

    const result = await service.get('child-1', teacher);

    expect(result.childId).toBe('child-1');
    expect(result.childName).toBe('Alex');
    expect(result.domains).toHaveLength(4);
  });
});
