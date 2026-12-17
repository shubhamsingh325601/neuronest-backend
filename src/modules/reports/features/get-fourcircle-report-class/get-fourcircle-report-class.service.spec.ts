import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { GetFourCircleReportClassService } from './get-fourcircle-report-class.service';

describe('GetFourCircleReportClassService', () => {
  const prisma = {
    child: { findUnique: jest.fn() },
    schoolUser: { findFirst: jest.fn() },
    quickLog: { findMany: jest.fn() },
    goal: { findMany: jest.fn() },
    review: { findMany: jest.fn() },
    goalObservation: { findMany: jest.fn() },
  };
  let service: GetFourCircleReportClassService;

  const senco: AuthenticatedUser = {
    id: 'senco-1',
    email: 'senco@example.com',
    role: Role.SENCO_ADMIN,
    status: 'ACTIVE' as never,
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [GetFourCircleReportClassService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(GetFourCircleReportClassService);
  });

  it('404s when the child does not exist', async () => {
    prisma.child.findUnique.mockResolvedValue(null);

    await expect(service.get('child-1', senco)).rejects.toThrow(NotFoundException);
  });

  it('forbids a SENCO_ADMIN who does not manage the child\'s school', async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', schoolId: 'school-1' });
    prisma.schoolUser.findFirst.mockResolvedValue(null);

    await expect(service.get('child-1', senco)).rejects.toThrow(ForbiddenException);
  });

  it('builds the report for a managed child', async () => {
    prisma.child.findUnique
      .mockResolvedValueOnce({ id: 'child-1', schoolId: 'school-1' })
      .mockResolvedValueOnce({ id: 'child-1', name: 'Alex' });
    prisma.schoolUser.findFirst.mockResolvedValue({ id: 'membership-1' });
    prisma.quickLog.findMany.mockResolvedValue([]);
    prisma.goal.findMany.mockResolvedValue([]);
    prisma.review.findMany.mockResolvedValue([]);
    prisma.goalObservation.findMany.mockResolvedValue([]);

    const result = await service.get('child-1', senco);

    expect(result.childId).toBe('child-1');
    expect(result.childName).toBe('Alex');
  });
});
