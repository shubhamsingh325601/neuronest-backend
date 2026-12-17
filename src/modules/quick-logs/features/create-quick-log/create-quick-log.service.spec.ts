import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { QuickLogCategory, Role } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { CreateQuickLogService } from './create-quick-log.service';

describe('CreateQuickLogService', () => {
  const prisma = {
    child: { findUnique: jest.fn() },
    schoolUser: { findFirst: jest.fn() },
    teacherChildAssignment: { findUnique: jest.fn() },
    quickLog: { create: jest.fn() },
  };
  let service: CreateQuickLogService;

  const parent: AuthenticatedUser = {
    id: 'parent-1',
    email: 'parent@example.com',
    role: Role.PARENT,
    status: 'ACTIVE' as never,
  };
  const coverStaff: AuthenticatedUser = {
    id: 'cover-1',
    email: 'cover@example.com',
    role: Role.COVER_STAFF,
    status: 'ACTIVE' as never,
  };
  const dto = { category: QuickLogCategory.SENSORY, note: 'Covered ears at the fire drill.' };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [CreateQuickLogService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(CreateQuickLogService);
  });

  it('404s when the child does not exist', async () => {
    prisma.child.findUnique.mockResolvedValue(null);

    await expect(service.create('child-1', parent, dto)).rejects.toThrow(NotFoundException);
  });

  it("forbids a PARENT who is not the child's own parent", async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', parentId: 'someone-else', schoolId: null });

    await expect(service.create('child-1', parent, dto)).rejects.toThrow(ForbiddenException);
  });

  it('forbids COVER_STAFF unconditionally (no rota entity exists yet)', async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', parentId: null, schoolId: 'school-1' });

    await expect(service.create('child-1', coverStaff, dto)).rejects.toThrow(ForbiddenException);
  });

  it('rejects an occurredAt in the future', async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', parentId: 'parent-1', schoolId: null });
    const future = new Date(Date.now() + 60_000).toISOString();

    await expect(
      service.create('child-1', parent, { ...dto, occurredAt: future }),
    ).rejects.toThrow(BadRequestException);
  });

  it("creates the log for the child's own parent", async () => {
    prisma.child.findUnique.mockResolvedValue({ id: 'child-1', parentId: 'parent-1', schoolId: null });
    const created = {
      id: 'log-1',
      childId: 'child-1',
      authorId: 'parent-1',
      category: dto.category,
      note: dto.note,
      occurredAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    prisma.quickLog.create.mockResolvedValue(created);

    const result = await service.create('child-1', parent, dto);

    expect(prisma.quickLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ childId: 'child-1', authorId: 'parent-1', category: dto.category, note: dto.note }),
    });
    expect(result.id).toBe('log-1');
  });
});
