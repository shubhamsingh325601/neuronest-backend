import { ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { ListMyClassService } from './list-my-class.service';

describe('ListMyClassService', () => {
  const prisma = { child: { findMany: jest.fn() } };
  let service: ListMyClassService;

  const teacher: AuthenticatedUser = {
    id: 'teacher-1',
    email: 'teacher@example.com',
    role: Role.TEACHER_TA,
    status: 'ACTIVE' as never,
  };
  const coverStaff: AuthenticatedUser = {
    id: 'cover-1',
    email: 'cover@example.com',
    role: Role.COVER_STAFF,
    status: 'ACTIVE' as never,
  };
  const parent: AuthenticatedUser = {
    id: 'parent-1',
    email: 'parent@example.com',
    role: Role.PARENT,
    status: 'ACTIVE' as never,
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [ListMyClassService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(ListMyClassService);
  });

  it("returns a TEACHER_TA's assigned children", async () => {
    prisma.child.findMany.mockResolvedValue([
      {
        id: 'child-1',
        parentId: null,
        schoolId: 'school-1',
        name: 'Alex',
        dateOfBirth: new Date('2019-05-14'),
        preferredName: null,
        gender: null,
        primaryLanguage: null,
        accommodations: null,
        clinicalProfile: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    const result = await service.list(teacher);

    expect(prisma.child.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { teacherAssignments: { some: { teacherId: 'teacher-1' } } },
      }),
    );
    expect(result).toHaveLength(1);
  });

  it('always returns an empty list for COVER_STAFF (no rota entity yet)', async () => {
    const result = await service.list(coverStaff);

    expect(result).toEqual([]);
    expect(prisma.child.findMany).not.toHaveBeenCalled();
  });

  it('forbids any other role', async () => {
    await expect(service.list(parent)).rejects.toThrow(ForbiddenException);
  });
});
