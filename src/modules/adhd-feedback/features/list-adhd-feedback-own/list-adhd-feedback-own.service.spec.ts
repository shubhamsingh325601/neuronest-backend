import { Role } from '@prisma/client';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { ListAdhdFeedbackOwnService } from './list-adhd-feedback-own.service';

describe('ListAdhdFeedbackOwnService', () => {
  const caller: AuthenticatedUser = { id: 'parent-1', role: Role.PARENT } as AuthenticatedUser;

  it("lists the caller's own child's entries, newest first", async () => {
    const entry = {
      id: 'entry-1',
      childId: 'child-1',
      recordedById: 'parent-1',
      doseDescription: '10mg morning',
      response: 'IMPROVED',
      notes: null,
      recordedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const prisma = {
      child: { findUnique: jest.fn().mockResolvedValue({ id: 'child-1' }) },
      adhdFeedbackEntry: { findMany: jest.fn().mockResolvedValue([entry]) },
    };
    const service = new ListAdhdFeedbackOwnService(prisma as any);

    const result = await service.list(caller);

    expect(prisma.adhdFeedbackEntry.findMany).toHaveBeenCalledWith({
      where: { childId: 'child-1' },
      orderBy: [{ recordedAt: 'desc' }, { id: 'desc' }],
    });
    expect(result).toEqual([entry]);
  });

  it('returns an empty list when the caller has no child profile yet', async () => {
    const prisma = { child: { findUnique: jest.fn().mockResolvedValue(null) }, adhdFeedbackEntry: { findMany: jest.fn() } };
    const service = new ListAdhdFeedbackOwnService(prisma as any);

    const result = await service.list(caller);

    expect(result).toEqual([]);
    expect(prisma.adhdFeedbackEntry.findMany).not.toHaveBeenCalled();
  });
});
