import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { GoalStatus, ReviewOutcome, Role, UserStatus } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { CompleteReviewService } from './complete-review.service';

describe('CompleteReviewService', () => {
  const tx = { review: { update: jest.fn(), create: jest.fn() }, goal: { update: jest.fn() } };
  const prisma = {
    child: { findUnique: jest.fn() },
    review: { findUnique: jest.fn() },
    $transaction: jest.fn(),
  };
  let service: CompleteReviewService;

  const parent: AuthenticatedUser = {
    id: 'parent-1',
    email: 'parent@example.com',
    role: Role.PARENT,
    status: UserStatus.ACTIVE,
  };
  const review = (over: Record<string, unknown> = {}) => ({
    id: 'review-1',
    childId: 'child-1',
    goalId: 'goal-1',
    scheduledFor: new Date(),
    completedAt: null,
    outcome: null,
    notes: null,
    reviewedById: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...over,
  });

  beforeEach(async () => {
    jest.resetAllMocks();
    prisma.$transaction.mockImplementation((fn: (t: typeof tx) => unknown) => fn(tx));
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', parentId: 'parent-1', schoolId: null });
    const moduleRef = await Test.createTestingModule({
      providers: [CompleteReviewService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(CompleteReviewService);
  });

  it('404s when the review does not exist', async () => {
    prisma.review.findUnique.mockResolvedValue(null);

    await expect(
      service.complete('child-1', 'review-1', parent, { outcome: ReviewOutcome.CONTINUE }),
    ).rejects.toThrow(NotFoundException);
  });

  it('404s when the review belongs to a different child', async () => {
    prisma.review.findUnique.mockResolvedValue(review({ childId: 'other-child' }));

    await expect(
      service.complete('child-1', 'review-1', parent, { outcome: ReviewOutcome.CONTINUE }),
    ).rejects.toThrow(NotFoundException);
  });

  it('409s when the review was already completed', async () => {
    prisma.review.findUnique.mockResolvedValue(review({ completedAt: new Date() }));

    await expect(
      service.complete('child-1', 'review-1', parent, { outcome: ReviewOutcome.CONTINUE }),
    ).rejects.toThrow(ConflictException);
  });

  it('schedules the next review for CONTINUE without touching the goal', async () => {
    prisma.review.findUnique.mockResolvedValue(review());
    tx.review.update.mockResolvedValue(review({ completedAt: new Date(), outcome: ReviewOutcome.CONTINUE }));

    await service.complete('child-1', 'review-1', parent, { outcome: ReviewOutcome.CONTINUE });

    expect(tx.goal.update).not.toHaveBeenCalled();
    expect(tx.review.create).toHaveBeenCalledWith({
      data: { childId: 'child-1', goalId: 'goal-1', scheduledFor: expect.any(Date) },
    });
  });

  it('schedules the next review for ADJUST without touching the goal', async () => {
    prisma.review.findUnique.mockResolvedValue(review());
    tx.review.update.mockResolvedValue(review({ completedAt: new Date(), outcome: ReviewOutcome.ADJUST }));

    await service.complete('child-1', 'review-1', parent, { outcome: ReviewOutcome.ADJUST });

    expect(tx.goal.update).not.toHaveBeenCalled();
    expect(tx.review.create).toHaveBeenCalled();
  });

  it('marks the goal ACHIEVED and does not schedule another review', async () => {
    prisma.review.findUnique.mockResolvedValue(review());
    tx.review.update.mockResolvedValue(review({ completedAt: new Date(), outcome: ReviewOutcome.ACHIEVED }));

    await service.complete('child-1', 'review-1', parent, { outcome: ReviewOutcome.ACHIEVED });

    expect(tx.goal.update).toHaveBeenCalledWith({
      where: { id: 'goal-1' },
      data: { status: GoalStatus.ACHIEVED },
    });
    expect(tx.review.create).not.toHaveBeenCalled();
  });

  it('marks the goal DISCONTINUED and does not schedule another review', async () => {
    prisma.review.findUnique.mockResolvedValue(review());
    tx.review.update.mockResolvedValue(review({ completedAt: new Date(), outcome: ReviewOutcome.DISCONTINUED }));

    await service.complete('child-1', 'review-1', parent, { outcome: ReviewOutcome.DISCONTINUED });

    expect(tx.goal.update).toHaveBeenCalledWith({
      where: { id: 'goal-1' },
      data: { status: GoalStatus.DISCONTINUED },
    });
    expect(tx.review.create).not.toHaveBeenCalled();
  });

  it('trims notes and records the reviewer', async () => {
    prisma.review.findUnique.mockResolvedValue(review());
    tx.review.update.mockResolvedValue(review({ completedAt: new Date(), outcome: ReviewOutcome.CONTINUE }));

    await service.complete('child-1', 'review-1', parent, {
      outcome: ReviewOutcome.CONTINUE,
      notes: '  went well  ',
    });

    expect(tx.review.update).toHaveBeenCalledWith({
      where: { id: 'review-1' },
      data: { completedAt: expect.any(Date), outcome: ReviewOutcome.CONTINUE, notes: 'went well', reviewedById: 'parent-1' },
    });
  });
});
