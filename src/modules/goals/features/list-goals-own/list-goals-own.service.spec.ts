import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { ListGoalsOwnService } from './list-goals-own.service';

describe('ListGoalsOwnService', () => {
  const prisma = { child: { findUnique: jest.fn() }, goal: { findMany: jest.fn() } };
  let service: ListGoalsOwnService;

  const parent: AuthenticatedUser = {
    id: 'parent-1',
    email: 'parent@example.com',
    role: Role.PARENT,
    status: 'ACTIVE' as never,
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [ListGoalsOwnService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(ListGoalsOwnService);
  });

  it('returns an empty list when the caller has no child yet', async () => {
    prisma.child.findUnique.mockResolvedValue(null);

    const result = await service.list(parent);

    expect(result).toEqual([]);
    expect(prisma.goal.findMany).not.toHaveBeenCalled();
  });

  it("lists the caller's own child's goals", async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1' });
    prisma.goal.findMany.mockResolvedValue([
      {
        id: 'goal-1',
        childId: 'child-1',
        createdById: 'parent-1',
        strategyId: null,
        title: 'Goal',
        description: null,
        status: 'ACTIVE',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    const result = await service.list(parent);

    expect(prisma.goal.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { childId: 'child-1' } }),
    );
    expect(result).toHaveLength(1);
  });
});
