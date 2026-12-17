import { ForbiddenException } from '@nestjs/common';
import { Role } from '@prisma/client';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { ListAdhdFeedbackClassService } from './list-adhd-feedback-class.service';

describe('ListAdhdFeedbackClassService', () => {
  const sencoCaller: AuthenticatedUser = { id: 'senco-1', role: Role.SENCO_ADMIN } as AuthenticatedUser;

  it("lists a child's entries when the SENCo manages its school", async () => {
    const entry = {
      id: 'entry-1',
      childId: 'child-1',
      recordedById: 'senco-1',
      doseDescription: '10mg morning',
      response: 'SIDE_EFFECTS',
      notes: 'Reduced appetite at lunch.',
      recordedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const prisma = {
      child: { findUnique: jest.fn().mockResolvedValue({ id: 'child-1', schoolId: 'school-1' }) },
      schoolUser: { findFirst: jest.fn().mockResolvedValue({ id: 'membership-1' }) },
      adhdFeedbackEntry: { findMany: jest.fn().mockResolvedValue([entry]) },
    };
    const service = new ListAdhdFeedbackClassService(prisma as any);

    const result = await service.list('child-1', sencoCaller);

    expect(prisma.adhdFeedbackEntry.findMany).toHaveBeenCalledWith({
      where: { childId: 'child-1' },
      orderBy: [{ recordedAt: 'desc' }, { id: 'desc' }],
    });
    expect(result).toEqual([entry]);
  });

  it('refuses a SENCo-admin who does not manage this child\'s school', async () => {
    const prisma = {
      child: { findUnique: jest.fn().mockResolvedValue({ id: 'child-1', schoolId: 'school-1' }) },
      schoolUser: { findFirst: jest.fn().mockResolvedValue(null) },
      adhdFeedbackEntry: { findMany: jest.fn() },
    };
    const service = new ListAdhdFeedbackClassService(prisma as any);

    await expect(service.list('child-1', sencoCaller)).rejects.toThrow(ForbiddenException);
  });
});
