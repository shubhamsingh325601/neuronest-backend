import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { GetTtsReportService } from './get-tts-report.service';

describe('GetTtsReportService', () => {
  const prisma = {
    school: { findUnique: jest.fn() },
    schoolUser: { findFirst: jest.fn() },
    goal: { findMany: jest.fn() },
  };
  let service: GetTtsReportService;

  const practiceLead: AuthenticatedUser = {
    id: 'lead-1',
    email: 'lead@example.com',
    role: Role.PRACTICE_LEAD,
    status: 'ACTIVE' as never,
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [GetTtsReportService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(GetTtsReportService);
  });

  it('404s when the school does not exist', async () => {
    prisma.school.findUnique.mockResolvedValue(null);

    await expect(service.get('school-1', practiceLead)).rejects.toThrow(NotFoundException);
  });

  it('forbids a PRACTICE_LEAD with no membership at the school', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.schoolUser.findFirst.mockResolvedValue(null);

    await expect(service.get('school-1', practiceLead)).rejects.toThrow(ForbiddenException);
  });

  it("builds the report from the school's goals", async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.schoolUser.findFirst.mockResolvedValue({ id: 'membership-1' });
    prisma.goal.findMany.mockResolvedValue([]);

    const result = await service.get('school-1', practiceLead);

    expect(result.schoolId).toBe('school-1');
    expect(result.averageDays).toBeNull();
    expect(prisma.goal.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { child: { schoolId: 'school-1' } } }),
    );
  });
});
