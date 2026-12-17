import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { LinkGoalObservationOwnService } from './link-goal-observation-own.service';

describe('LinkGoalObservationOwnService', () => {
  const prisma = {
    goal: { findUnique: jest.fn() },
    quickLog: { findUnique: jest.fn() },
    goalObservation: { findUnique: jest.fn(), create: jest.fn() },
  };
  let service: LinkGoalObservationOwnService;

  const parent: AuthenticatedUser = {
    id: 'parent-1',
    email: 'parent@example.com',
    role: Role.PARENT,
    status: 'ACTIVE' as never,
  };
  const dto = { quickLogId: 'log-1' };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [LinkGoalObservationOwnService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(LinkGoalObservationOwnService);
  });

  it('404s when the goal does not exist', async () => {
    prisma.goal.findUnique.mockResolvedValue(null);

    await expect(service.link('goal-1', parent, dto)).rejects.toThrow(NotFoundException);
  });

  it("forbids a PARENT who does not own the goal's child", async () => {
    prisma.goal.findUnique.mockResolvedValue({ id: 'goal-1', childId: 'child-1', child: { parentId: 'someone-else' } });

    await expect(service.link('goal-1', parent, dto)).rejects.toThrow(ForbiddenException);
  });

  it("404s when the quick log belongs to a different child", async () => {
    prisma.goal.findUnique.mockResolvedValue({ id: 'goal-1', childId: 'child-1', child: { parentId: 'parent-1' } });
    prisma.quickLog.findUnique.mockResolvedValue({ id: 'log-1', childId: 'child-2' });

    await expect(service.link('goal-1', parent, dto)).rejects.toThrow(NotFoundException);
  });

  it('rejects a duplicate link', async () => {
    prisma.goal.findUnique.mockResolvedValue({ id: 'goal-1', childId: 'child-1', child: { parentId: 'parent-1' } });
    prisma.quickLog.findUnique.mockResolvedValue({ id: 'log-1', childId: 'child-1' });
    prisma.goalObservation.findUnique.mockResolvedValue({ id: 'existing' });

    await expect(service.link('goal-1', parent, dto)).rejects.toThrow(ConflictException);
  });

  it('links the observation', async () => {
    prisma.goal.findUnique.mockResolvedValue({ id: 'goal-1', childId: 'child-1', child: { parentId: 'parent-1' } });
    prisma.quickLog.findUnique.mockResolvedValue({ id: 'log-1', childId: 'child-1' });
    prisma.goalObservation.findUnique.mockResolvedValue(null);
    prisma.goalObservation.create.mockResolvedValue({
      id: 'obs-1',
      goalId: 'goal-1',
      quickLogId: 'log-1',
      linkedById: 'parent-1',
      createdAt: new Date(),
    });

    const result = await service.link('goal-1', parent, dto);

    expect(prisma.goalObservation.create).toHaveBeenCalledWith({
      data: { goalId: 'goal-1', quickLogId: 'log-1', linkedById: 'parent-1' },
    });
    expect(result.id).toBe('obs-1');
  });
});
