import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { AddSchoolMemberService } from './add-school-member.service';

describe('AddSchoolMemberService', () => {
  const prisma = {
    school: { findUnique: jest.fn() },
    schoolUser: { findFirst: jest.fn(), findUnique: jest.fn(), create: jest.fn() },
    user: { findUnique: jest.fn() },
  };
  let service: AddSchoolMemberService;

  const platformAdmin: AuthenticatedUser = {
    id: 'admin-1',
    email: 'admin@example.com',
    role: Role.PLATFORM_ADMIN,
    status: 'ACTIVE' as never,
  };
  const sencoAdmin: AuthenticatedUser = {
    id: 'senco-1',
    email: 'senco@example.com',
    role: Role.SENCO_ADMIN,
    status: 'ACTIVE' as never,
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [AddSchoolMemberService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(AddSchoolMemberService);
  });

  it('404s when the school does not exist', async () => {
    prisma.school.findUnique.mockResolvedValue(null);

    await expect(
      service.add('school-1', { userId: 'user-1', role: Role.TEACHER_TA }, platformAdmin),
    ).rejects.toThrow(NotFoundException);
  });

  it('lets a PLATFORM_ADMIN add a member unconditionally', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.user.findUnique.mockResolvedValue({ id: 'user-1', role: Role.TEACHER_TA });
    prisma.schoolUser.findUnique.mockResolvedValue(null);
    prisma.schoolUser.create.mockResolvedValue({
      id: 'su-1',
      userId: 'user-1',
      schoolId: 'school-1',
      role: Role.TEACHER_TA,
      createdAt: new Date(),
      user: { name: 'Teacher One', email: 'teacher@example.com' },
    });

    const result = await service.add('school-1', { userId: 'user-1', role: Role.TEACHER_TA }, platformAdmin);

    expect(prisma.schoolUser.findFirst).not.toHaveBeenCalled();
    expect(result.userName).toBe('Teacher One');
  });

  it('forbids a SENCO_ADMIN who is not a member of that school', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.schoolUser.findFirst.mockResolvedValue(null);

    await expect(
      service.add('school-1', { userId: 'user-1', role: Role.TEACHER_TA }, sencoAdmin),
    ).rejects.toThrow(ForbiddenException);
  });

  it('lets a SENCO_ADMIN add a member at their own school', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.schoolUser.findFirst.mockResolvedValue({ id: 'su-senco' });
    prisma.user.findUnique.mockResolvedValue({ id: 'user-1', role: Role.TEACHER_TA });
    prisma.schoolUser.findUnique.mockResolvedValue(null);
    prisma.schoolUser.create.mockResolvedValue({
      id: 'su-1',
      userId: 'user-1',
      schoolId: 'school-1',
      role: Role.TEACHER_TA,
      createdAt: new Date(),
      user: { name: 'Teacher One', email: 'teacher@example.com' },
    });

    const result = await service.add('school-1', { userId: 'user-1', role: Role.TEACHER_TA }, sencoAdmin);

    expect(result.role).toBe(Role.TEACHER_TA);
  });

  it('rejects a role that is not school-scoped', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });

    await expect(
      service.add('school-1', { userId: 'user-1', role: Role.PLATFORM_ADMIN }, platformAdmin),
    ).rejects.toThrow(ConflictException);
  });

  it('404s when the target user does not exist', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(
      service.add('school-1', { userId: 'user-1', role: Role.TEACHER_TA }, platformAdmin),
    ).rejects.toThrow(NotFoundException);
  });

  it('rejects when the target user\'s account role does not match', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.user.findUnique.mockResolvedValue({ id: 'user-1', role: Role.COVER_STAFF });

    await expect(
      service.add('school-1', { userId: 'user-1', role: Role.TEACHER_TA }, platformAdmin),
    ).rejects.toThrow(ConflictException);
  });

  it('rejects a duplicate membership', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.user.findUnique.mockResolvedValue({ id: 'user-1', role: Role.TEACHER_TA });
    prisma.schoolUser.findUnique.mockResolvedValue({ id: 'existing' });

    await expect(
      service.add('school-1', { userId: 'user-1', role: Role.TEACHER_TA }, platformAdmin),
    ).rejects.toThrow(ConflictException);
  });
});
