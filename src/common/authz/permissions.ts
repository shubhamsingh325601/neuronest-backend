import { Role } from '@prisma/client';

/**
 * Static permission catalogue for Phase 1.
 *
 * Only the permissions actually enforced by a route this phase are listed. When rules
 * become conditional / ownership-based across domains, this same map feeds a
 * `@casl/ability` factory — see docs/rbac.md. No schema change is needed to get there.
 */
export const PERMISSIONS = [
  'user:read:self',
  'user:deactivate:self',
  // Core Care Domain (Phase 4). Ownership scoping for `child:read` is enforced in the
  // service, not here — see docs/rbac.md.
  'child:create:self',
  'child:read',
  // Backend API completion (Phase 8). Admin-only lifecycle/discovery permissions, plus
  // one new self-scope permission — see docs/rbac.md decision notes.
  'user:manage-status',
  'user:list',
  'admin-summary:read',
  'user:change-password:self',
  // Background job queue (Phase 11). ADMIN only: `job:read` lists/gets jobs (the DEAD rows
  // are the error list); `job:manage` requeues a DEAD job and triggers a run-now pass.
  'job:read',
  'job:manage',
  // Consent record (Phase 12). Scoping is service-level — see docs/rbac.md §6.
  'consent:read',
  'consent:manage:self',
  // Parent app integration (Phase 17). child:update:self is PARENT-only (service checks ownership).
  'user:update:self',
  'child:update:self',
  // TEMPORARY testing aid: an ADMIN mints a short-lived token that acts as a PARENT, so the parent
  // features can be tried from the admin site. ADMIN only (through the spread) and inert unless
  // IMPERSONATION_ENABLED=true. Remove before real families use the app (docs/rbac.md).
  'user:impersonate',
  // Schools (NeuroNestle M1.2). PLATFORM_ADMIN onboards/lists schools; other roles read
  // only their own school once school membership (school_users) is consumed elsewhere.
  'school:manage',
  'school:read',
  // School membership (NeuroNestle M1.2). `school:read:self` is every school-scoped role's
  // own "which school(s) am I in" lookup — the primitive the mobile RoleGate reads.
  // `school-member:manage`/`school-member:read` are PLATFORM_ADMIN (any school) and
  // SENCO_ADMIN (own school only, checked in the service against their own SchoolUser row).
  'school:read:self',
  'school-member:manage',
  'school-member:read',
  // Child profiles + role-to-child linking (NeuroNestle M1.3 — NEURONESTLE_PLAN.md §M1.3).
  // `child:manage:school` creates/updates a child at a school and assigns its teachers;
  // scoping ("own school" for SENCO_ADMIN, "every school they belong to" for
  // PRACTICE_LEAD) is enforced in the service — see docs/rbac.md. `child:read:school` is
  // its read counterpart. `child:read:class` is a TEACHER_TA/COVER_STAFF's own
  // assigned-children view; for COVER_STAFF this is intentionally empty until a "today"
  // rota entity exists (M2) — see ListMyClassService.
  'child:manage:school',
  'child:read:school',
  'child:read:class',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/**
 * Self-service actions an impersonated session may not take: they would change the real account's
 * credentials or lock it. Refused by PermissionsGuard with IMPERSONATION_RESTRICTED.
 */
export const IMPERSONATION_BLOCKED_PERMISSIONS: readonly Permission[] = [
  'user:change-password:self',
  'user:deactivate:self',
];

const SELF_PERMISSIONS: Permission[] = [
  'user:read:self',
  'user:deactivate:self',
  'user:change-password:self',
  'user:update:self',
];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  [Role.PARENT]: [
    ...SELF_PERMISSIONS,
    'child:create:self',
    'child:update:self',
    'child:read',
    'consent:read',
    'consent:manage:self',
  ],
  // Legacy role (pre-NeuroNestle). No module grants it any access any more — the
  // clinician/plan/call/coaching/AI-chat domains it used are all deleted. Kept only
  // because the Prisma `Role` enum still has the value (NEURONESTLE_PLAN.md §3/§4:
  // removed once every route is rewired, same pass that drops this enum value).
  [Role.CLINICIAN]: [...SELF_PERMISSIONS],
  // Legacy role (pre-NeuroNestle). See the CLINICIAN entry above — same reasoning.
  [Role.EXPERT]: [...SELF_PERMISSIONS],
  [Role.ADMIN]: [...PERMISSIONS],
  // NeuroNestle roles (M1.2 cutover — see NEURONESTLE_PLAN.md §3). Permission sets are
  // seeded with self-service only; each new domain module (schools, children, quick-logs,
  // goals, strategies, reviews, passport, evidence-pack, adhd-feedback, compass, reports)
  // adds its own permission strings here as it's built, per the role×feature matrix.
  [Role.SENCO_ADMIN]: [
    ...SELF_PERMISSIONS,
    'school:read:self',
    'school-member:manage',
    'school-member:read',
    'child:manage:school',
    'child:read:school',
  ],
  [Role.TEACHER_TA]: [...SELF_PERMISSIONS, 'school:read:self', 'child:read:class'],
  [Role.COVER_STAFF]: [...SELF_PERMISSIONS, 'school:read:self', 'child:read:class'],
  [Role.CHILD]: [...SELF_PERMISSIONS, 'school:read:self'],
  [Role.PRACTICE_LEAD]: [
    ...SELF_PERMISSIONS,
    'school:read:self',
    'school-member:read',
    'child:manage:school',
    'child:read:school',
  ],
  [Role.PLATFORM_ADMIN]: [...PERMISSIONS],
};

export function roleHasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}
