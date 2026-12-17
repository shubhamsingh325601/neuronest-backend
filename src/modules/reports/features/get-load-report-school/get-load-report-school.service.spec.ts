import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { GetLoadReportSchoolService } from './get-load-report-school.service';

describe('GetLoadReportSchoolService', () => {
  const prisma = {
    school: { findUnique: jest.fn() },
    schoolUser: { findFirst: jest.fn() },
    teacherChildAssignment: { findMany: jest.fn() },
    goal: { findMany: jest.fn() },
    review: { findMany: jest.fn() },
    quickLog: { findMany: jest.fn() },
  };
  let service: GetLoadReportSchoolService;

  const senco: AuthenticatedUser = {
    id: 'senco-1',
    email: 'senco@example.com',
    role: Role.SENCO_ADMIN,
    status: 'ACTIVE' as never,
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [GetLoadReportSchoolService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(GetLoadReportSchoolService);
  });

  it('404s when the school does not exist', async () => {
    prisma.school.findUnique.mockResolvedValue(null);

    await expect(service.get('school-1', senco)).rejects.toThrow(NotFoundException);
  });

  it('forbids a SENCO_ADMIN with no membership at the school', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.schoolUser.findFirst.mockResolvedValue(null);

    await expect(service.get('school-1', senco)).rejects.toThrow(ForbiddenException);
  });

  it('returns an empty row set when nobody is assigned yet', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.schoolUser.findFirst.mockResolvedValue({ id: 'membership-1' });
    prisma.teacherChildAssignment.findMany.mockResolvedValue([]);

    const result = await service.get('school-1', senco);

    expect(result.rows).toEqual([]);
    expect(prisma.goal.findMany).not.toHaveBeenCalled();
  });

  it('builds one row per teacher assigned at the school', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.schoolUser.findFirst.mockResolvedValue({ id: 'membership-1' });
    prisma.teacherChildAssignment.findMany.mockResolvedValue([
      { teacherId: 'teacher-1', childId: 'child-1', teacher: { name: 'Ms Lee' } },
    ]);
    prisma.goal.findMany.mockResolvedValue([{ childId: 'child-1' }]);
    prisma.review.findMany.mockResolvedValue([]);
    prisma.quickLog.findMany.mockResolvedValue([{ childId: 'child-1' }]);

    const result = await service.get('school-1', senco);

    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toEqual(
      expect.objectContaining({ teacherId: 'teacher-1', teacherName: 'Ms Lee', assignedChildCount: 1, activeGoalCount: 1 }),
    );
  });
});
