import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { GetChildPassportService } from './get-child-passport.service';

describe('GetChildPassportService', () => {
  const childRow = {
    id: 'child-1',
    name: 'Alex',
    preferredName: 'Al',
    dateOfBirth: new Date('2018-01-01'),
    accommodations: 'Needs a quiet space during transitions.',
    parentId: 'parent-1',
    schoolId: 'school-1',
  };

  const quickLogRow = { id: 'log-1', childId: 'child-1', authorId: 'u1', category: 'SENSORY', note: 'n', occurredAt: new Date(), createdAt: new Date(), updatedAt: new Date() };
  const goalRow = { id: 'goal-1', childId: 'child-1', createdById: 'u1', strategyId: null, title: 't', description: null, status: 'ACTIVE', createdAt: new Date(), updatedAt: new Date() };
  const reviewRow = { id: 'review-1', childId: 'child-1', goalId: 'goal-1', scheduledFor: new Date(), completedAt: null, outcome: null, notes: null, reviewedById: null, createdAt: new Date(), updatedAt: new Date() };

  const buildPrisma = (overrides: Record<string, any> = {}) => ({
    child: {
      findUnique: jest.fn().mockResolvedValue(childRow),
      findUniqueOrThrow: jest.fn().mockResolvedValue(childRow),
    },
    teacherChildAssignment: { findUnique: jest.fn() },
    schoolUser: { findFirst: jest.fn() },
    childConsentGrant: { findUnique: jest.fn().mockResolvedValue(null) },
    quickLog: { findMany: jest.fn().mockResolvedValue([quickLogRow]) },
    goal: { findMany: jest.fn().mockResolvedValue([goalRow]) },
    review: { findMany: jest.fn().mockResolvedValue([reviewRow]) },
    ...overrides,
  });

  const parentCaller: AuthenticatedUser = { id: 'parent-1', role: Role.PARENT } as AuthenticatedUser;
  const teacherCaller: AuthenticatedUser = { id: 'teacher-1', role: Role.TEACHER_TA } as AuthenticatedUser;

  it('returns every section unconditionally for the child\'s own parent', async () => {
    const prisma = buildPrisma();
    const service = new GetChildPassportService(prisma as any);

    const result = await service.get('child-1', parentCaller);

    expect(result.accommodations).toBe(childRow.accommodations);
    expect(result.quickLogs).toHaveLength(1);
    expect(result.goals).toHaveLength(1);
    expect(result.reviews).toHaveLength(1);
    expect(result.sharing).toEqual({ passport: true, quickLogs: true, goals: true, reviews: true });
    expect(prisma.childConsentGrant.findUnique).not.toHaveBeenCalled();
  });

  it('throws NotFoundException for a missing child', async () => {
    const prisma = buildPrisma({ child: { findUnique: jest.fn().mockResolvedValue(null), findUniqueOrThrow: jest.fn() } });
    const service = new GetChildPassportService(prisma as any);

    await expect(service.get('missing', parentCaller)).rejects.toThrow(NotFoundException);
  });

  it('throws ForbiddenException for a parent who is not this child\'s parent', async () => {
    const prisma = buildPrisma();
    const service = new GetChildPassportService(prisma as any);

    await expect(service.get('child-1', { id: 'someone-else', role: Role.PARENT } as AuthenticatedUser)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('withholds ungranted sections for a school-side role', async () => {
    const prisma = buildPrisma({
      teacherChildAssignment: { findUnique: jest.fn().mockResolvedValue({ id: 'assignment-1' }) },
      childConsentGrant: {
        findUnique: jest.fn().mockImplementation(({ where }: any) =>
          where.childId_category.category === 'GOALS' ? Promise.resolve({ revokedAt: null }) : Promise.resolve(null),
        ),
      },
    });
    const service = new GetChildPassportService(prisma as any);

    const result = await service.get('child-1', teacherCaller);

    expect(result.accommodations).toBeNull();
    expect(result.quickLogs).toEqual([]);
    expect(result.goals).toHaveLength(1);
    expect(result.reviews).toEqual([]);
    expect(result.sharing).toEqual({ passport: false, quickLogs: false, goals: true, reviews: false });
  });

  it('throws ForbiddenException for a teacher with no assignment to this child', async () => {
    const prisma = buildPrisma({ teacherChildAssignment: { findUnique: jest.fn().mockResolvedValue(null) } });
    const service = new GetChildPassportService(prisma as any);

    await expect(service.get('child-1', teacherCaller)).rejects.toThrow(ForbiddenException);
  });
});
