import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { SchoolMemberDto } from '@modules/schools/shared/school-member.dto';
import { isSchoolScopedRole } from '@modules/schools/shared/school-scoped-roles';
import { AddSchoolMemberDto } from './dto/add-school-member.dto';

/**
 * Adds a user to a school's roster with a given role.
 *
 * Ownership (docs/rbac.md shape — see `GetChildService` for the precedent):
 * - PLATFORM_ADMIN: unconditional.
 * - SENCO_ADMIN: only for a school where they themselves hold a SENCO_ADMIN SchoolUser row.
 *
 * The target user's global `role` column (what actually drives `roleHasPermission`) must
 * already equal the school role being granted — a SchoolUser row scopes *which* school a
 * role-holder belongs to, it does not itself grant the role. The "rare multi-role" case
 * described on the SchoolUser model is deferred until a real feature needs it.
 */
@Injectable()
export class AddSchoolMemberService {
  constructor(private readonly prisma: PrismaService) {}

  async add(schoolId: string, dto: AddSchoolMemberDto, caller: AuthenticatedUser): Promise<SchoolMemberDto> {
    const school = await this.prisma.school.findUnique({ where: { id: schoolId }, select: { id: true } });
    if (!school) {
      throw new NotFoundException({ code: 'SCHOOL_NOT_FOUND', message: 'No school with that id.' });
    }

    await this.assertCallerCanManage(schoolId, caller);

    if (!isSchoolScopedRole(dto.role)) {
      throw new ConflictException({
        code: 'ROLE_NOT_SCHOOL_SCOPED',
        message: 'That role cannot be assigned at a school.',
      });
    }

    const user = await this.prisma.user.findUnique({ where: { id: dto.userId }, select: { id: true, role: true } });
    if (!user) {
      throw new NotFoundException({ code: 'USER_NOT_FOUND', message: 'No user with that id.' });
    }
    if (user.role !== dto.role) {
      throw new ConflictException({
        code: 'ROLE_MISMATCH',
        message: "The user's account role does not match the role being assigned at this school.",
      });
    }

    const existing = await this.prisma.schoolUser.findUnique({
      where: { schoolId_userId_role: { schoolId, userId: user.id, role: dto.role } },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException({
        code: 'ALREADY_A_MEMBER',
        message: 'This user already holds that role at this school.',
      });
    }

    const row = await this.prisma.schoolUser.create({
      data: { schoolId, userId: user.id, role: dto.role },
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
