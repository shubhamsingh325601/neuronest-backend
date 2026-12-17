import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { ListSchoolMembersService } from './list-school-members.service';

describe('ListSchoolMembersService', () => {
  const prisma = {
    school: { findUnique: jest.fn() },
    schoolUser: { findFirst: jest.fn(), findMany: jest.fn() },
  };
  let service: ListSchoolMembersService;

  const platformAdmin: AuthenticatedUser = {
    id: 'admin-1',
    email: 'admin@example.com',
    role: Role.PLATFORM_ADMIN,
    status: 'ACTIVE' as never,
  };
  const teacher: AuthenticatedUser = {
    id: 'teacher-1',
    email: 'teacher@example.com',
    role: Role.TEACHER_TA,
    status: 'ACTIVE' as never,
  };
  const practiceLead: AuthenticatedUser = {
    id: 'lead-1',
    email: 'lead@example.com',
    role: Role.PRACTICE_LEAD,
    status: 'ACTIVE' as never,
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [ListSchoolMembersService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(ListSchoolMembersService);
  });

  it('404s when the school does not exist', async () => {
    prisma.school.findUnique.mockResolvedValue(null);

    await expect(service.list('school-1', platformAdmin)).rejects.toThrow(NotFoundException);
  });

  it('lets a PLATFORM_ADMIN list any school roster', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.schoolUser.findMany.mockResolvedValue([
      {
        id: 'su-1',
        userId: 'user-1',
        schoolId: 'school-1',
        role: Role.TEACHER_TA,
        createdAt: new Date(),
        user: { name: 'Teacher One', email: 'teacher@example.com' },
      },
    ]);

    const result = await service.list('school-1', platformAdmin);

    expect(prisma.schoolUser.findFirst).not.toHaveBeenCalled();
    expect(result).toHaveLength(1);
  });

  it('forbids a role with no roster-read permission shape (e.g. TEACHER_TA)', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });

    await expect(service.list('school-1', teacher)).rejects.toThrow(ForbiddenException);
  });

  it('lets a PRACTICE_LEAD list the roster of a school where they hold a PRACTICE_LEAD row', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.schoolUser.findFirst.mockResolvedValue({ id: 'su-lead' });
    prisma.schoolUser.findMany.mockResolvedValue([]);

    const result = await service.list('school-1', practiceLead);

    expect(prisma.schoolUser.findFirst).toHaveBeenCalledWith({
      where: { schoolId: 'school-1', userId: 'lead-1', role: Role.PRACTICE_LEAD },
      select: { id: true },
    });
    expect(result).toEqual([]);
  });

  it('forbids a PRACTICE_LEAD listing a school they do not belong to', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.schoolUser.findFirst.mockResolvedValue(null);

    await expect(service.list('school-1', practiceLead)).rejects.toThrow(ForbiddenException);
  });
});
