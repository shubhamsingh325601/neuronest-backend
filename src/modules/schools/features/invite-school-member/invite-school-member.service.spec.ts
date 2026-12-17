import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Prisma, Role } from '@prisma/client';
import { CallbackUrlService } from '@common/email/callback-url.service';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { InvitationService } from '@modules/auth/shared/invitation.service';
import { InviteSchoolMemberService } from './invite-school-member.service';

describe('InviteSchoolMemberService', () => {
  const prisma = {
    school: { findUnique: jest.fn() },
    schoolUser: { findFirst: jest.fn(), findUnique: jest.fn(), create: jest.fn() },
    user: { findUnique: jest.fn() },
    $transaction: jest.fn(),
  };
  const invitations = { enqueue: jest.fn(), kick: jest.fn() };
  let service: InviteSchoolMemberService;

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
    prisma.$transaction.mockImplementation((cb: (tx: unknown) => unknown) => cb(prisma));
    const moduleRef = await Test.createTestingModule({
      providers: [
        InviteSchoolMemberService,
        { provide: PrismaService, useValue: prisma },
        { provide: InvitationService, useValue: invitations },
        { provide: CallbackUrlService, useValue: { assertAllowed: (url?: string) => url } },
      ],
    }).compile();
    service = moduleRef.get(InviteSchoolMemberService);
  });

  it('404s when the school does not exist', async () => {
    prisma.school.findUnique.mockResolvedValue(null);

    await expect(
      service.invite('school-1', { name: 'Jordan', email: 'jordan@example.com', role: Role.TEACHER_TA }, platformAdmin),
    ).rejects.toThrow(NotFoundException);
  });

  it('forbids a SENCO_ADMIN who is not a member of that school', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.schoolUser.findFirst.mockResolvedValue(null);

    await expect(
      service.invite('school-1', { name: 'Jordan', email: 'jordan@example.com', role: Role.TEACHER_TA }, sencoAdmin),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects a role that cannot be invited (e.g. CHILD)', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });

    await expect(
      service.invite('school-1', { name: 'Robin', email: 'robin@example.com', role: Role.CHILD }, platformAdmin),
    ).rejects.toThrow(ConflictException);
  });

  it('creates an INVITED user + school membership and queues the invitation, for a brand-new email', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.schoolUser.create.mockResolvedValue({
      id: 'su-1',
      userId: 'user-1',
      schoolId: 'school-1',
      role: Role.TEACHER_TA,
      createdAt: new Date(),
      user: { name: 'Jordan Lee', email: 'jordan.lee@example.com' },
    });
    const txUserCreate = jest.fn().mockResolvedValue({ id: 'user-1' });
    prisma.$transaction.mockImplementation((cb: (tx: unknown) => unknown) =>
      cb({ ...prisma, user: { create: txUserCreate }, schoolUser: prisma.schoolUser }),
    );

    const result = await service.invite(
      'school-1',
      { name: 'Jordan Lee', email: ' Jordan.Lee@Example.com ', role: Role.TEACHER_TA, callbackUrl: 'https://app.example/setup' },
      platformAdmin,
    );

    expect(txUserCreate).toHaveBeenCalledWith({
      data: {
        email: 'jordan.lee@example.com',
        name: 'Jordan Lee',
        role: Role.TEACHER_TA,
        status: 'INVITED',
        passwordHash: null,
        emailVerifiedAt: null,
      },
      select: { id: true },
    });
    expect(prisma.schoolUser.create).toHaveBeenCalledWith({
      data: { schoolId: 'school-1', userId: 'user-1', role: Role.TEACHER_TA },
      include: { user: { select: { name: true, email: true } } },
    });
    expect(invitations.enqueue).toHaveBeenCalledWith(expect.anything(), 'user-1', 'https://app.example/setup');
    expect(invitations.kick).toHaveBeenCalledTimes(1);
    expect(result.userName).toBe('Jordan Lee');
  });

  it('409s EMAIL_ALREADY_REGISTERED on a create race (unique-violation)', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.$transaction.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('dup', { code: 'P2002', clientVersion: 'x' }),
    );

    await expect(
      service.invite('school-1', { name: 'Jordan', email: 'jordan@example.com', role: Role.TEACHER_TA }, platformAdmin),
    ).rejects.toMatchObject({ response: { code: 'EMAIL_ALREADY_REGISTERED' } });
  });

  it('attaches an existing user with a matching role straight away, with no new invitation', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.user.findUnique.mockResolvedValue({ id: 'user-1', role: Role.PRACTICE_LEAD });
    prisma.schoolUser.findUnique.mockResolvedValue(null);
    prisma.schoolUser.create.mockResolvedValue({
      id: 'su-2',
      userId: 'user-1',
      schoolId: 'school-2',
      role: Role.PRACTICE_LEAD,
      createdAt: new Date(),
      user: { name: 'Priya Sharma', email: 'priya@example.com' },
    });

    const result = await service.invite(
      'school-2',
      { name: 'ignored', email: 'priya@example.com', role: Role.PRACTICE_LEAD },
      platformAdmin,
    );

    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(invitations.enqueue).not.toHaveBeenCalled();
    expect(result.role).toBe(Role.PRACTICE_LEAD);
  });

  it('409s ROLE_MISMATCH when the email belongs to an existing user with a different role', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.user.findUnique.mockResolvedValue({ id: 'user-1', role: Role.COVER_STAFF });

    await expect(
      service.invite('school-1', { name: 'x', email: 'cover@example.com', role: Role.TEACHER_TA }, platformAdmin),
    ).rejects.toThrow(ConflictException);
  });

  it('409s ALREADY_A_MEMBER when the existing user already holds that role at this school', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.user.findUnique.mockResolvedValue({ id: 'user-1', role: Role.TEACHER_TA });
    prisma.schoolUser.findUnique.mockResolvedValue({ id: 'existing' });

    await expect(
      service.invite('school-1', { name: 'x', email: 'teacher@example.com', role: Role.TEACHER_TA }, platformAdmin),
    ).rejects.toThrow(ConflictException);
  });

  it('lets a SENCO_ADMIN invite a member at their own school', async () => {
    prisma.school.findUnique.mockResolvedValue({ id: 'school-1' });
    prisma.schoolUser.findFirst.mockResolvedValue({ id: 'su-senco' });
    prisma.user.findUnique.mockResolvedValue(null);
    const txUserCreate = jest.fn().mockResolvedValue({ id: 'user-1' });
    prisma.$transaction.mockImplementation((cb: (tx: unknown) => unknown) =>
      cb({ ...prisma, user: { create: txUserCreate }, schoolUser: prisma.schoolUser }),
    );
    prisma.schoolUser.create.mockResolvedValue({
      id: 'su-1',
      userId: 'user-1',
      schoolId: 'school-1',
      role: Role.COVER_STAFF,
      createdAt: new Date(),
      user: { name: 'Sam Rivera', email: 'sam@example.com' },
    });

    const result = await service.invite(
      'school-1',
      { name: 'Sam Rivera', email: 'sam@example.com', role: Role.COVER_STAFF },
      sencoAdmin,
    );

    expect(result.role).toBe(Role.COVER_STAFF);
  });
});
