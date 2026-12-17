import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import type { PrismaService } from '@common/prisma/prisma.service';
import { assertCanManageSchoolChildren } from '@modules/schools/shared/assert-school-child-access';

function forbidden(): ForbiddenException {
  return new ForbiddenException({
    code: 'FORBIDDEN',
    message: 'You do not have permission to access this resource.',
  });
}

/**
 * Ownership check for every `compass:read:class` route (NeuroNestle M3.1 — NEURONESTLE_PLAN.md
 * §3/§6). Only reached by SENCO_ADMIN, PRACTICE_LEAD, and TEACHER_TA — the three roles that
 * hold this permission; see `ROLE_PERMISSIONS`. Mirrors `assertGoalClassChildAccess`.
 * - PLATFORM_ADMIN: unconditional.
 * - SENCO_ADMIN / PRACTICE_LEAD: the child must belong to a school the caller manages.
 * - TEACHER_TA: must hold a live `TeacherChildAssignment` for this child.
 */
export async function assertCompassClassChildAccess(
  prisma: PrismaService,
  childId: string,
  caller: AuthenticatedUser,
): Promise<{ id: string; schoolId: string | null }> {
  const child = await prisma.child.findUnique({
    where: { id: childId },
    select: { id: true, schoolId: true },
  });
  if (!child) {
    throw new NotFoundException({ code: 'CHILD_NOT_FOUND', message: 'No child with that id.' });
  }

  if (caller.role === Role.PLATFORM_ADMIN) {
    return child;
  }
  if (caller.role === Role.SENCO_ADMIN || caller.role === Role.PRACTICE_LEAD) {
    if (!child.schoolId) {
      throw forbidden();
    }
    await assertCanManageSchoolChildren(prisma, child.schoolId, caller);
    return child;
  }
  if (caller.role === Role.TEACHER_TA) {
    const assignment = await prisma.teacherChildAssignment.findUnique({
      where: { teacherId_childId: { teacherId: caller.id, childId } },
      select: { id: true },
    });
    if (!assignment) {
      throw forbidden();
    }
    return child;
  }
  throw forbidden();
}
