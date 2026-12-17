import { ForbiddenException, Injectable } from '@nestjs/common';
import { Role } from '@prisma/client';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import { PrismaService } from '@common/prisma/prisma.service';
import { ChildDto } from '@modules/children/shared/child.dto';

/**
 * `child:read:class` is held by both TEACHER_TA and COVER_STAFF (NeuroNestle M1.3), but they
 * resolve to different scopes, same shape as `child:read` (docs/rbac.md §6):
 * - TEACHER_TA: children with a live `TeacherChildAssignment` for this caller.
 * - COVER_STAFF: always empty. "Today's cover" has no rota/schedule entity yet (M2) — there
 *   is nothing to scope a cover-staff member's view to. Granting the permission now (rather
 *   than withholding it) keeps this route's shape ready for M2 to fill in.
 */
@Injectable()
export class ListMyClassService {
  constructor(private readonly prisma: PrismaService) {}

  async list(caller: AuthenticatedUser): Promise<ChildDto[]> {
    if (caller.role === Role.COVER_STAFF) {
      return [];
    }
    if (caller.role !== Role.TEACHER_TA) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'You do not have permission to access this resource.',
      });
    }

    const rows = await this.prisma.child.findMany({
      where: { teacherAssignments: { some: { teacherId: caller.id } } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return rows.map(ChildDto.from);
  }
}
