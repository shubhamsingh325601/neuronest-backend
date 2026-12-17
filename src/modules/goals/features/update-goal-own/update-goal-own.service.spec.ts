import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { GoalStatus, Role } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { UpdateGoalOwnService } from './update-goal-own.service';

describe('UpdateGoalOwnService', () => {
  const prisma = {
    goal: { findUnique: jest.fn(), update: jest.fn() },
    strategy: { findFirst: jest.fn() },
  };
  let service: UpdateGoalOwnService;

  const parent: AuthenticatedUser = {
    id: 'parent-1',
    email: 'parent@example.com',
    role: Role.PARENT,
    status: 'ACTIVE' as never,
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [UpdateGoalOwnService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(UpdateGoalOwnService);
  });

  it('404s when the goal does not exist', async () => {
    prisma.goal.findUnique.mockResolvedValue(null);

    await expect(service.update('goal-1', parent, { status: GoalStatus.ACHIEVED })).rejects.toThrow(
      NotFoundException,
    );
  });

  it("forbids a PARENT who does not own the goal's child", async () => {
    prisma.goal.findUnique.mockResolvedValue({ id: 'goal-1', child: { parentId: 'someone-else' } });

    await expect(service.update('goal-1', parent, { status: GoalStatus.ACHIEVED })).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('rejects an empty update', async () => {
    prisma.goal.findUnique.mockResolvedValue({ id: 'goal-1', child: { parentId: 'parent-1' } });

    await expect(service.update('goal-1', parent, {})).rejects.toThrow(BadRequestException);
  });

  it('updates the status', async () => {
    prisma.goal.findUnique.mockResolvedValue({ id: 'goal-1', child: { parentId: 'parent-1' } });
    prisma.goal.update.mockResolvedValue({
      id: 'goal-1',
      childId: 'child-1',
      createdById: 'parent-1',
      strategyId: null,
      title: 'Goal',
      description: null,
      status: GoalStatus.ACHIEVED,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await service.update('goal-1', parent, { status: GoalStatus.ACHIEVED });

    expect(prisma.goal.update).toHaveBeenCalledWith({
      where: { id: 'goal-1' },
      data: { status: GoalStatus.ACHIEVED },
    });
    expect(result.status).toBe(GoalStatus.ACHIEVED);
  });
});
