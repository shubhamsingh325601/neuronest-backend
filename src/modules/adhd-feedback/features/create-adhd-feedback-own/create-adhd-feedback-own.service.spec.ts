import { NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { CreateAdhdFeedbackOwnService } from './create-adhd-feedback-own.service';

describe('CreateAdhdFeedbackOwnService', () => {
  const caller: AuthenticatedUser = { id: 'parent-1', role: Role.PARENT } as AuthenticatedUser;

  it("creates an entry for the caller's own child", async () => {
    const prisma = {
      child: { findUnique: jest.fn().mockResolvedValue({ id: 'child-1' }) },
      adhdFeedbackEntry: {
        create: jest.fn().mockResolvedValue({
          id: 'entry-1',
          childId: 'child-1',
          recordedById: 'parent-1',
          doseDescription: '10mg morning',
          response: 'IMPROVED',
          notes: null,
          recordedAt: new Date(),
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
      },
    };
    const service = new CreateAdhdFeedbackOwnService(prisma as any);

    const result = await service.create(caller, { doseDescription: ' 10mg morning ', response: 'IMPROVED' as any });

    expect(prisma.adhdFeedbackEntry.create).toHaveBeenCalledWith({
      data: { childId: 'child-1', recordedById: 'parent-1', doseDescription: '10mg morning', response: 'IMPROVED', notes: null },
    });
    expect(result.id).toBe('entry-1');
  });

  it('throws NotFoundException when the caller has no child profile yet', async () => {
    const prisma = { child: { findUnique: jest.fn().mockResolvedValue(null) }, adhdFeedbackEntry: { create: jest.fn() } };
    const service = new CreateAdhdFeedbackOwnService(prisma as any);

    await expect(service.create(caller, { doseDescription: 'x', response: 'IMPROVED' as any })).rejects.toThrow(
      NotFoundException,
    );
  });
});
