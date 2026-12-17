import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Role, UserStatus } from '@prisma/client';
import { CallbackUrlService } from '@common/email/callback-url.service';
import { PrismaService } from '@common/prisma/prisma.service';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { InvitationService } from '@modules/auth/shared/invitation.service';
import { SchoolMemberDto } from '@modules/schools/shared/school-member.dto';
import { isInvitableSchoolRole } from '@modules/schools/shared/school-scoped-roles';
import { InviteSchoolMemberDto } from './dto/invite-school-member.dto';

/**
 * Invites a user to a school's roster by email, for the common case where the SENCo/platform
 * admin does not already know the target's `userId` (that direct path is
 * `AddSchoolMemberService`). Two outcomes:
 *
 * - **Email belongs to an existing user:** attached to the roster immediately, no email sent —
 *   this is also how a PRACTICE_LEAD picks up a *second* school (see the `SchoolUser` model
 *   doc comment). Their account `role` must already match `dto.role` (same invariant as
 *   `AddSchoolMemberService` — a `SchoolUser` row scopes which school a role-holder belongs to,
 *   it does not grant the role), else `409 ROLE_MISMATCH`.
 * - **New email:** creates an `INVITED` `User` with `dto.role` and the `SchoolUser` row in one
 *   transaction (mirrors `CreateClinicianService`), then queues the same account-setup email
 *   used for clinicians/experts (`InvitationService`, now a shared `auth` primitive).
 *
 * Ownership is the same shape as `AddSchoolMemberService.assertCallerCanManage`: PLATFORM_ADMIN
 * unconditional, SENCO_ADMIN only for a school where they hold a SENCO_ADMIN `SchoolUser` row.
 * Duplicated rather than imported — see `ListSchoolMembersService`'s doc comment for why.
 */
@Injectable()
export class InviteSchoolMemberService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly invitations: InvitationService,
    private readonly callbackUrls: CallbackUrlService,
  ) {}

  async invite(schoolId: string, dto: InviteSchoolMemberDto, caller: AuthenticatedUser): Promise<SchoolMemberDto> {
    const school = await this.prisma.school.findUnique({ where: { id: schoolId }, select: { id: true } });
    if (!school) {
      throw new NotFoundException({ code: 'SCHOOL_NOT_FOUND', message: 'No school with that id.' });
    }

    await this.assertCallerCanManage(schoolId, caller);

    if (!isInvitableSchoolRole(dto.role)) {
      throw new ConflictException({
        code: 'ROLE_NOT_INVITABLE',
        message: 'That role cannot be invited to a school by email.',
      });
    }

    const callbackUrl = this.callbackUrls.assertAllowed(dto.callbackUrl);
    const email = dto.email.toLowerCase().trim();

    const existing = await this.prisma.user.findUnique({ where: { email }, select: { id: true, role: true } });
    if (existing) {
      return this.attachExisting(schoolId, existing.id, existing.role, dto.role);
    }

    try {
      const row = await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            email,
            name: dto.name,
            role: dto.role,
            status: UserStatus.INVITED,
            passwordHash: null,
            emailVerifiedAt: null,
          },
          select: { id: true },
        });
        const member = await tx.schoolUser.create({
          data: { schoolId, userId: user.id, role: dto.role },
          include: { user: { select: { name: true, email: true } } },
        });
        await this.invitations.enqueue(tx, user.id, callbackUrl);
        return member;
      });
      await this.invitations.kick();
      return SchoolMemberDto.from(row);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException({
          code: 'EMAIL_ALREADY_REGISTERED',
          message: 'A user with this email already exists.',
        });
      }
      throw err;
    }
  }

  private async attachExisting(
    schoolId: string,
    userId: string,
    userRole: Role,
    requestedRole: Role,
  ): Promise<SchoolMemberDto> {
    if (userRole !== requestedRole) {
      throw new ConflictException({
        code: 'ROLE_MISMATCH',
        message: "An account with this email already exists with a different role.",
      });
    }

    const existingMembership = await this.prisma.schoolUser.findUnique({
      where: { schoolId_userId_role: { schoolId, userId, role: requestedRole } },
      select: { id: true },
    });
    if (existingMembership) {
      throw new ConflictException({
        code: 'ALREADY_A_MEMBER',
        message: 'This user already holds that role at this school.',
      });
    }

    const row = await this.prisma.schoolUser.create({
      data: { schoolId, userId, role: requestedRole },
      include: { user: { select: { name: true, email: true } } },
    });
    return SchoolMemberDto.from(row);
  }

  private async assertCallerCanManage(schoolId: string, caller: AuthenticatedUser): Promise<void> {
    if (caller.role === Role.PLATFORM_ADMIN) {
      return;
    }
    if (caller.role === Role.SENCO_ADMIN) {
      const membership = await this.prisma.schoolUser.findFirst({
        where: { schoolId, userId: caller.id, role: Role.SENCO_ADMIN },
        select: { id: true },
      });
      if (membership) {
        return;
      }
    }
    throw new ForbiddenException({
      code: 'FORBIDDEN',
      message: 'You do not have permission to manage this school.',
    });
  }
}
