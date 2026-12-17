import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { ListReviewsService } from './list-reviews.service';

describe('ListReviewsService', () => {
  const prisma = {
    child: { findUnique: jest.fn() },
    schoolUser: { findFirst: jest.fn() },
    teacherChildAssignment: { findUnique: jest.fn() },
    review: { findMany: jest.fn() },
  };
  let service: ListReviewsService;

  const parent: AuthenticatedUser = {
    id: 'parent-1',
    email: 'parent@example.com',
    role: Role.PARENT,
    status: 'ACTIVE' as never,
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [ListReviewsService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(ListReviewsService);
  });

  it('404s when the child does not exist', async () => {
    prisma.child.findUnique.mockResolvedValue(null);

    await expect(service.list('child-1', parent)).rejects.toThrow(NotFoundException);
  });

  it("forbids a PARENT who is not the child's own parent", async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', parentId: 'someone-else', schoolId: null });

    await expect(service.list('child-1', parent)).rejects.toThrow(ForbiddenException);
  });

  it('lists reviews for the child', async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', parentId: 'parent-1', schoolId: null });
    prisma.review.findMany.mockResolvedValue([]);

    const result = await service.list('child-1', parent);

    expect(prisma.review.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { childId: 'child-1' } }),
    );
    expect(result).toEqual([]);
  });
});
