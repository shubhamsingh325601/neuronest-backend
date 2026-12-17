import { ForbiddenException } from '@nestjs/common';
import { Role } from '@prisma/client';
import type { AuthenticatedUser } from '@common/authz/jwt-payload.type';
import type { PrismaService } from '@common/prisma/prisma.service';

function forbidden(): ForbiddenException {
  return new ForbiddenException({
    code: 'FORBIDDEN',
    message: 'You do not have permission to manage this school.',
  });
}

/**
 * Ownership check shared by every `child:manage:school` / `child:read:school` route
 * (NeuroNestle M1.3 — docs/rbac.md): same shape as `AddSchoolMemberService.assertCallerCanManage`,
 * plus PRACTICE_LEAD, who may hold a `PRACTICE_LEAD` `SchoolUser` row at more than one school.
 * - PLATFORM_ADMIN: unconditional.
 * - SENCO_ADMIN / PRACTICE_LEAD: only for a school where they hold a matching `SchoolUser` row.
 */
export async function assertCanManageSchoolChildren(
  prisma: PrismaService,
  schoolId: string,
  caller: AuthenticatedUser,
): Promise<void> {
  if (caller.role === Role.PLATFORM_ADMIN) {
    return;
  }
  if (caller.role === Role.SENCO_ADMIN || caller.role === Role.PRACTICE_LEAD) {
    const membership = await prisma.schoolUser.findFirst({
      where: { schoolId, userId: caller.id, role: caller.role },
      select: { id: true },
    });
    if (membership) {
      return;
    }
  }
  throw forbidden();
}

/** Every school id the caller may manage children at — the multi-school shape `PRACTICE_LEAD` needs for list/read routes. `null` means "every school" (PLATFORM_ADMIN). */
export async function schoolIdsCallerCanManage(
  prisma: PrismaService,
  caller: AuthenticatedUser,
): Promise<string[] | null> {
  if (caller.role === Role.PLATFORM_ADMIN) {
    return null;
  }
  if (caller.role === Role.SENCO_ADMIN || caller.role === Role.PRACTICE_LEAD) {
    const memberships = await prisma.schoolUser.findMany({
      where: { userId: caller.id, role: caller.role },
      select: { schoolId: true },
    });
    return memberships.map((m) => m.schoolId);
  }
  throw forbidden();
}
