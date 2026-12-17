import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { GetCompassOwnService } from './get-compass-own.service';

describe('GetCompassOwnService', () => {
  const prisma = {
    child: { findUnique: jest.fn() },
    quickLog: { findMany: jest.fn() },
    goal: { findMany: jest.fn() },
    review: { findMany: jest.fn() },
    goalObservation: { findMany: jest.fn() },
  };
  let service: GetCompassOwnService;

  const parent: AuthenticatedUser = {
    id: 'parent-1',
    email: 'parent@example.com',
    role: Role.PARENT,
    status: 'ACTIVE' as never,
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [GetCompassOwnService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(GetCompassOwnService);
  });

  it('404s when the caller has no child profile yet', async () => {
    prisma.child.findUnique.mockResolvedValue(null);

    await expect(service.get(parent)).rejects.toThrow(NotFoundException);
  });

  it("builds the caller's own child's Compass", async () => {
    prisma.child.findUnique
      .mockResolvedValueOnce({ id: 'child-1' })
      .mockResolvedValueOnce({ id: 'child-1', name: 'Alex' });
    prisma.quickLog.findMany.mockResolvedValue([]);
    prisma.goal.findMany.mockResolvedValue([]);
    prisma.review.findMany.mockResolvedValue([]);
    prisma.goalObservation.findMany.mockResolvedValue([]);

    const result = await service.get(parent);

    expect(prisma.child.findUnique).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ where: { parentId: 'parent-1' } }),
    );
    expect(result.childId).toBe('child-1');
    expect(result.childName).toBe('Alex');
    expect(result.domains).toHaveLength(4);
    expect(result.overallScore).toBeNull();
  });
});
