import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { GetBiasReportService } from './get-bias-report.service';

describe('GetBiasReportService', () => {
  const prisma = {
    school: { findUnique: jest.fn() },
    schoolUser: { findFirst: jest.fn() },
    child: { findMany: jest.fn() },
  };
  let service: GetBiasReportService;

  const senco: AuthenticatedUser = {
    id: 'senco-1',
    email: 'senco@example.com',
    role: Role.SENCO_ADMIN,
    status: 'ACTIVE' as never,
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [GetBiasReportService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(GetBiasReportService);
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

  it('builds the report from the school\'s children', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.schoolUser.findFirst.mockResolvedValue({ id: 'membership-1' });
    prisma.child.findMany.mockResolvedValue([
      { gender: 'Boy', quickLogs: [{ id: 'q1' }], goals: [], reviews: [] },
    ]);

    const result = await service.get('school-1', senco);

    expect(result.schoolId).toBe('school-1');
    expect(result.groups).toHaveLength(1);
    expect(result.groups[0].group).toBe('Boy');
  });
});
