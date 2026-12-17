import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ConsentCategory, Role, UserStatus } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { GetConsentMatrixService } from './get-consent-matrix.service';

describe('GetConsentMatrixService', () => {
  const prisma = {
    child: { findUnique: jest.fn() },
    childConsentGrant: { findMany: jest.fn() },
  };
  let service: GetConsentMatrixService;

  const asUser = (id: string, role: Role): AuthenticatedUser => ({
    id,
    email: `${id}@example.com`,
    role,
    status: UserStatus.ACTIVE,
  });

  beforeEach(async () => {
    jest.resetAllMocks();
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', parentId: 'parent-1' });
    prisma.childConsentGrant.findMany.mockResolvedValue([]);
    const moduleRef = await Test.createTestingModule({
      providers: [GetConsentMatrixService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(GetConsentMatrixService);
  });

  it('404s when the child does not exist', async () => {
    prisma.child.findUnique.mockResolvedValue(null);

    await expect(service.get('x', asUser('parent-1', Role.PARENT))).rejects.toThrow(NotFoundException);
  });

  it("403s for another parent", async () => {
    await expect(service.get('child-1', asUser('other', Role.PARENT))).rejects.toThrow(ForbiddenException);
  });

  it('returns all 5 categories as NONE when nothing has been granted', async () => {
    const result = await service.get('child-1', asUser('parent-1', Role.PARENT));

    expect(result).toHaveLength(5);
    expect(result.every((e) => e.status === 'NONE')).toBe(true);
  });

  it('lets ADMIN read any child without an ownership check', async () => {
    prisma.childConsentGrant.findMany.mockResolvedValue([
      { childId: 'child-1', category: ConsentCategory.PASSPORT, grantedById: 'parent-1', grantedAt: new Date(), revokedAt: null, updatedAt: new Date() },
    ]);

    const result = await service.get('child-1', asUser('admin-1', Role.ADMIN));

    expect(result.find((e) => e.category === ConsentCategory.PASSPORT)?.status).toBe('GRANTED');
  });
});
