import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { CreateGoalOwnService } from './create-goal-own.service';

describe('CreateGoalOwnService', () => {
  const prisma = {
    child: { findUnique: jest.fn() },
    strategy: { findFirst: jest.fn() },
    goal: { create: jest.fn() },
  };
  let service: CreateGoalOwnService;

  const parent: AuthenticatedUser = {
    id: 'parent-1',
    email: 'parent@example.com',
    role: Role.PARENT,
    status: 'ACTIVE' as never,
  };
  const dto = { title: 'Leave calmly during fire drills' };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [CreateGoalOwnService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(CreateGoalOwnService);
  });

  it('404s when the caller has no child yet', async () => {
    prisma.child.findUnique.mockResolvedValue(null);

    await expect(service.create(parent, dto)).rejects.toThrow(NotFoundException);
  });

  it('404s when strategyId does not reference an active strategy', async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1' });
    prisma.strategy.findFirst.mockResolvedValue(null);

    await expect(service.create(parent, { ...dto, strategyId: 'strategy-1' })).rejects.toThrow(
      NotFoundException,
    );
  });

  it('creates the goal for the caller\'s own child', async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1' });
    const created = {
      id: 'goal-1',
      childId: 'child-1',
      createdById: 'parent-1',
      strategyId: null,
      title: dto.title,
      description: null,
      status: 'ACTIVE',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    prisma.goal.create.mockResolvedValue(created);

    const result = await service.create(parent, dto);

    expect(prisma.goal.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ childId: 'child-1', createdById: 'parent-1', title: dto.title }),
    });
    expect(result.id).toBe('goal-1');
  });
});
