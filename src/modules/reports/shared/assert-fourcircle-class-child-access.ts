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
 * Ownership check for every `report:fourcircle:class` route (NeuroNestle M3.2 —
 * NEURONESTLE_PLAN.md §3/§6). Only SENCO_ADMIN and PRACTICE_LEAD hold this permission — the
 * §3 matrix does not grant the Four-Circle Impact Report to TEACHER_TA, unlike Compass.
 * - PLATFORM_ADMIN: unconditional.
 * - SENCO_ADMIN / PRACTICE_LEAD: the child must belong to a school the caller manages.
 */
export async function assertFourCircleClassChildAccess(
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
  throw forbidden();
}
