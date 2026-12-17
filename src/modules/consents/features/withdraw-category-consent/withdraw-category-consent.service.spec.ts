import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ConsentCategory, Role, UserStatus } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { WithdrawCategoryConsentService } from './withdraw-category-consent.service';

describe('WithdrawCategoryConsentService', () => {
  const prisma = {
    child: { findUnique: jest.fn() },
    childConsentGrant: { updateMany: jest.fn(), findMany: jest.fn() },
  };
  let service: WithdrawCategoryConsentService;

  const asUser = (id: string, role: Role): AuthenticatedUser => ({
    id,
    email: `${id}@example.com`,
    role,
    status: UserStatus.ACTIVE,
  });
  const parent = asUser('parent-1', Role.PARENT);

  beforeEach(async () => {
    jest.resetAllMocks();
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', parentId: 'parent-1' });
    prisma.childConsentGrant.findMany.mockResolvedValue([]);
    const moduleRef = await Test.createTestingModule({
      providers: [WithdrawCategoryConsentService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(WithdrawCategoryConsentService);
  });

  it('404s when the child does not exist', async () => {
    prisma.child.findUnique.mockResolvedValue(null);

    await expect(
      service.withdraw('x', parent, { category: ConsentCategory.QUICK_LOGS }),
    ).rejects.toThrow(NotFoundException);
  });

  it("403s for another parent", async () => {
    await expect(
      service.withdraw('child-1', asUser('other', Role.PARENT), { category: ConsentCategory.QUICK_LOGS }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('is a no-op returning NONE when nothing was granted', async () => {
    const result = await service.withdraw('child-1', parent, { category: ConsentCategory.QUICK_LOGS });

    expect(prisma.childConsentGrant.updateMany).toHaveBeenCalledWith({
      where: { childId: 'child-1', category: ConsentCategory.QUICK_LOGS, revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(result.find((e) => e.category === ConsentCategory.QUICK_LOGS)?.status).toBe('NONE');
  });
});
