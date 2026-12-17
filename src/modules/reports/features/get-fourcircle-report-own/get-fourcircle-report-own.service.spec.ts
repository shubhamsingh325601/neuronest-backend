import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { GetFourCircleReportOwnService } from './get-fourcircle-report-own.service';

describe('GetFourCircleReportOwnService', () => {
  const prisma = {
    child: { findUnique: jest.fn() },
    quickLog: { findMany: jest.fn() },
    goal: { findMany: jest.fn() },
    review: { findMany: jest.fn() },
    goalObservation: { findMany: jest.fn() },
  };
  let service: GetFourCircleReportOwnService;

  const parent: AuthenticatedUser = {
    id: 'parent-1',
    email: 'parent@example.com',
    role: Role.PARENT,
    status: 'ACTIVE' as never,
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [GetFourCircleReportOwnService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(GetFourCircleReportOwnService);
  });

  it('404s when the caller has no child profile yet', async () => {
    prisma.child.findUnique.mockResolvedValue(null);

    await expect(service.get(parent)).rejects.toThrow(NotFoundException);
  });

  it("builds the caller's own child's report", async () => {
    prisma.child.findUnique
      .mockResolvedValueOnce({ id: 'child-1' })
      .mockResolvedValueOnce({ id: 'child-1', name: 'Alex' });
    prisma.quickLog.findMany.mockResolvedValue([]);
    prisma.goal.findMany.mockResolvedValue([]);
    prisma.review.findMany.mockResolvedValue([]);
    prisma.goalObservation.findMany.mockResolvedValue([]);

    const result = await service.get(parent);

    expect(result.childId).toBe('child-1');
    expect(result.childName).toBe('Alex');
    expect(result.domains).toHaveLength(4);
  });
});
