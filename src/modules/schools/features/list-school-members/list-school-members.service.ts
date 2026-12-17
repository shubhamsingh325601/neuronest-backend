import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { SchoolMemberDto } from '@modules/schools/shared/school-member.dto';

/**
 * A school's full roster. Same ownership shape as `AddSchoolMemberService`, plus
 * PRACTICE_LEAD (read-only — they need the roster to pick a teacher to assign a child
 * to, but `school-member:manage` stays SENCO_ADMIN-only):
 * - PLATFORM_ADMIN: unconditional.
 * - SENCO_ADMIN / PRACTICE_LEAD: only for a school where they themselves hold a matching
 *   SchoolUser row.
 *
 * No pagination — a school's staff roster is bounded by business rule, same as a child's
 * care team (`GET /v1/children/{id}/clinicians`).
 */
@Injectable()
export class ListSchoolMembersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(schoolId: string, caller: AuthenticatedUser): Promise<SchoolMemberDto[]> {
    const school = await this.prisma.school.findUnique({ where: { id: schoolId }, select: { id: true } });
    if (!school) {
      throw new NotFoundException({ code: 'SCHOOL_NOT_FOUND', message: 'No school with that id.' });
    }

    if (caller.role !== Role.PLATFORM_ADMIN) {
      if (caller.role !== Role.SENCO_ADMIN && caller.role !== Role.PRACTICE_LEAD) {
        throw this.forbidden();
      }
      const membership = await this.prisma.schoolUser.findFirst({
        where: { schoolId, userId: caller.id, role: caller.role },
        select: { id: true },
      });
      if (!membership) {
        throw this.forbidden();
      }
    }

    const rows = await this.prisma.schoolUser.findMany({
      where: { schoolId },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      include: { user: { select: { name: true, email: true } } },
    });
    return rows.map(SchoolMemberDto.from);
  }

  private forbidden(): ForbiddenException {
    return new ForbiddenException({
      code: 'FORBIDDEN',
      message: 'You do not have permission to access this resource.',
    });
  }
}
