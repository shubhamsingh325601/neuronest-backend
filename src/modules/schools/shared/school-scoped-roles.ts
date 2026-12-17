import { Role } from '@prisma/client';

/** Roles a user can hold *at* a school. Excludes PLATFORM_ADMIN (cross-school, not a member of any one school) and the legacy PARENT/CLINICIAN/ADMIN/EXPERT roles (pre-NeuroNestle, no school concept). */
export const SCHOOL_SCOPED_ROLES: readonly Role[] = [
  Role.SENCO_ADMIN,
  Role.TEACHER_TA,
  Role.COVER_STAFF,
  Role.CHILD,
  Role.PRACTICE_LEAD,
];

export function isSchoolScopedRole(role: Role): boolean {
  return SCHOOL_SCOPED_ROLES.includes(role);
}

/**
 * The subset of `SCHOOL_SCOPED_ROLES` that `InviteSchoolMemberService` may invite by email.
 * Excludes CHILD: no child-account creation/login flow exists yet (NEURONESTLE_PLAN.md M1
 * only scopes child *profiles*, created by `CreateSchoolChildService`, not child logins).
 */
export const INVITABLE_SCHOOL_ROLES: readonly Role[] = [
  Role.SENCO_ADMIN,
  Role.TEACHER_TA,
  Role.COVER_STAFF,
  Role.PRACTICE_LEAD,
];

export function isInvitableSchoolRole(role: Role): boolean {
  return INVITABLE_SCHOOL_ROLES.includes(role);
}
