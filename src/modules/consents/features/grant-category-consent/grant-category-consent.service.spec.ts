import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ConsentCategory, Role, UserStatus } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { GrantCategoryConsentService } from './grant-category-consent.service';

describe('GrantCategoryConsentService', () => {
  const prisma = {
    child: { findUnique: jest.fn() },
    childConsentGrant: { upsert: jest.fn(), findMany: jest.fn() },
  };
  let service: GrantCategoryConsentService;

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
      providers: [GrantCategoryConsentService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(GrantCategoryConsentService);
  });

  it('404s when the child does not exist', async () => {
    prisma.child.findUnique.mockResolvedValue(null);

    await expect(
      service.grant('x', parent, { category: ConsentCategory.QUICK_LOGS }),
    ).rejects.toThrow(NotFoundException);
  });

  it('403s for another parent and for admin', async () => {
    await expect(
      service.grant('child-1', asUser('other', Role.PARENT), { category: ConsentCategory.QUICK_LOGS }),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      service.grant('child-1', asUser('admin-1', Role.ADMIN), { category: ConsentCategory.QUICK_LOGS }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('upserts the row for the category and returns the full matrix', async () => {
    prisma.childConsentGrant.findMany.mockResolvedValue([
      { childId: 'child-1', category: ConsentCategory.QUICK_LOGS, grantedById: 'parent-1', grantedAt: new Date(), revokedAt: null, updatedAt: new Date() },
    ]);

    const result = await service.grant('child-1', parent, { category: ConsentCategory.QUICK_LOGS });

    expect(prisma.childConsentGrant.upsert).toHaveBeenCalledWith({
      where: { childId_category: { childId: 'child-1', category: ConsentCategory.QUICK_LOGS } },
      create: { childId: 'child-1', category: ConsentCategory.QUICK_LOGS, grantedById: 'parent-1' },
      update: { grantedById: 'parent-1', grantedAt: expect.any(Date), revokedAt: null },
    });
    expect(result).toHaveLength(5);
    expect(result.find((e) => e.category === ConsentCategory.QUICK_LOGS)?.status).toBe('GRANTED');
    expect(result.find((e) => e.category === ConsentCategory.GOALS)?.status).toBe('NONE');
  });
});
