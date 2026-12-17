import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { QuickLogCategory, Role } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { ListQuickLogsService } from './list-quick-logs.service';

describe('ListQuickLogsService', () => {
  const prisma = {
    child: { findUnique: jest.fn() },
    schoolUser: { findFirst: jest.fn() },
    teacherChildAssignment: { findUnique: jest.fn() },
    quickLog: { findMany: jest.fn() },
  };
  let service: ListQuickLogsService;

  const parent: AuthenticatedUser = {
    id: 'parent-1',
    email: 'parent@example.com',
    role: Role.PARENT,
    status: 'ACTIVE' as never,
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [ListQuickLogsService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(ListQuickLogsService);
  });

  it('404s when the child does not exist', async () => {
    prisma.child.findUnique.mockResolvedValue(null);

    await expect(service.list('child-1', parent, {})).rejects.toThrow(NotFoundException);
  });

  it("forbids a PARENT who is not the child's own parent", async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', parentId: 'someone-else', schoolId: null });

    await expect(service.list('child-1', parent, {})).rejects.toThrow(ForbiddenException);
  });

  it('returns the first page, newest observation first', async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', parentId: 'parent-1', schoolId: null });
    const row = {
      id: 'log-1',
      childId: 'child-1',
      authorId: 'parent-1',
      category: QuickLogCategory.MOOD,
      note: 'Smiled during music time.',
      occurredAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    prisma.quickLog.findMany.mockResolvedValue([row]);

    const result = await service.list('child-1', parent, {});

    expect(prisma.quickLog.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { childId: 'child-1' } }),
    );
    expect(result.data).toHaveLength(1);
    expect(result.nextCursor).toBeNull();
  });
});
