import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { GenerateEvidencePackService } from './generate-evidence-pack.service';

// pdfkit's real build pulls in fontkit, which ships ESM Jest can't parse under the default
// transform config. The unit tests only need "produces a non-empty PDF buffer", not real font
// embedding, so stub the whole library rather than widening transformIgnorePatterns for one route.
jest.mock('pdfkit', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => {
    const listeners: Record<string, Array<(...args: unknown[]) => void>> = {};
    const doc: Record<string, unknown> = {
      on: (event: string, cb: (...args: unknown[]) => void) => {
        (listeners[event] ||= []).push(cb);
        return doc;
      },
      fontSize: () => doc,
      text: () => doc,
      moveDown: () => doc,
      end: () => {
        listeners.data?.forEach((cb) => cb(Buffer.from('fake-pdf-bytes')));
        listeners.end?.forEach((cb) => cb());
      },
    };
    return doc;
  }),
}));

describe('GenerateEvidencePackService', () => {
  const childRow = {
    id: 'child-1',
    name: 'Alex',
    preferredName: 'Al',
    dateOfBirth: new Date('2018-01-01'),
    parentId: 'parent-1',
    schoolId: 'school-1',
  };

  const goalRow = { id: 'goal-1', childId: 'child-1', createdById: 'u1', strategyId: null, title: 'Leave calmly', description: null, status: 'ACTIVE', createdAt: new Date(), updatedAt: new Date() };
  const reviewRow = { id: 'review-1', childId: 'child-1', goalId: 'goal-1', scheduledFor: new Date(), completedAt: null, outcome: null, notes: null, reviewedById: null, createdAt: new Date(), updatedAt: new Date() };
  const quickLogRow = { id: 'log-1', childId: 'child-1', authorId: 'u1', category: 'SENSORY', note: 'Covered ears', occurredAt: new Date(), createdAt: new Date(), updatedAt: new Date() };

  const buildPrisma = (overrides: Record<string, any> = {}) => ({
    child: {
      findUnique: jest.fn().mockResolvedValue(childRow),
      findUniqueOrThrow: jest.fn().mockResolvedValue(childRow),
    },
    schoolUser: { findFirst: jest.fn() },
    childConsentGrant: { findUnique: jest.fn().mockResolvedValue(null) },
    goal: { findMany: jest.fn().mockResolvedValue([goalRow]) },
    review: { findMany: jest.fn().mockResolvedValue([reviewRow]) },
    quickLog: { findMany: jest.fn().mockResolvedValue([quickLogRow]) },
    ...overrides,
  });

  const parentCaller: AuthenticatedUser = { id: 'parent-1', role: Role.PARENT } as AuthenticatedUser;
  const sencoCaller: AuthenticatedUser = { id: 'senco-1', role: Role.SENCO_ADMIN } as AuthenticatedUser;

  it("generates a PDF buffer with every section for the child's own parent", async () => {
    const prisma = buildPrisma();
    const service = new GenerateEvidencePackService(prisma as any);

    const result = await service.generate('child-1', parentCaller);

    expect(result.filename).toBe('evidence-pack-child-1.pdf');
    expect(Buffer.isBuffer(result.buffer)).toBe(true);
    expect(result.buffer.length).toBeGreaterThan(0);
    expect(prisma.childConsentGrant.findUnique).not.toHaveBeenCalled();
  });

  it('throws NotFoundException for a missing child', async () => {
    const prisma = buildPrisma({ child: { findUnique: jest.fn().mockResolvedValue(null), findUniqueOrThrow: jest.fn() } });
    const service = new GenerateEvidencePackService(prisma as any);

    await expect(service.generate('missing', parentCaller)).rejects.toThrow(NotFoundException);
  });

  it('refuses a SENCo-admin who does not manage this child\'s school', async () => {
    const prisma = buildPrisma({ schoolUser: { findFirst: jest.fn().mockResolvedValue(null) } });
    const service = new GenerateEvidencePackService(prisma as any);

    await expect(service.generate('child-1', sencoCaller)).rejects.toThrow(ForbiddenException);
  });

  it('still produces a PDF when no section is shared with a school-side caller', async () => {
    const prisma = buildPrisma({ schoolUser: { findFirst: jest.fn().mockResolvedValue({ id: 'membership-1' }) } });
    const service = new GenerateEvidencePackService(prisma as any);

    const result = await service.generate('child-1', sencoCaller);

    expect(prisma.goal.findMany).not.toHaveBeenCalled();
    expect(prisma.review.findMany).not.toHaveBeenCalled();
    expect(prisma.quickLog.findMany).not.toHaveBeenCalled();
    expect(Buffer.isBuffer(result.buffer)).toBe(true);
  });
});
