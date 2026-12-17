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
  // Quick Logs + Pattern-to-Plan (NeuroNestle M2.1 — NEURONESTLE_PLAN.md §6). `log:write`
  // covers the whole quick-log feature (create and read-back) for the roles the §3 matrix
  // grants it to — scoping (school/class/own, and COVER_STAFF's documented no-rota gap) is
  // enforced in the service, see src/modules/quick-logs. `strategy:read` is the seeded Help
  // Now library's read permission. `goal:write:own`/`goal:write:class` split Goal CRUD the
  // same way the matrix splits it: PARENT's own child vs. school/class staff.
  'log:write',
  'strategy:read',
  'goal:write:own',
  'goal:write:class',
  // 2-week reviews (NeuroNestle M2.2 — NEURONESTLE_PLAN.md §6). One shared permission (unlike
  // goals) because the §3 matrix grants it to PARENT alongside staff — `review:write:class`
  // covers listing and completing a child's reviews for every role it's granted to; scoping
  // (school/class/own) is enforced in the service, see src/modules/reviews.
  'review:write:class',
  // Voice Bridge + sharing (NeuroNestle M2.3 — NEURONESTLE_PLAN.md §3/§6). `passport:read`
  // is the §3 matrix's "Child Passport" row — granted to every role the matrix checks except
  // CHILD (no parent/self-pairing exists yet to scope a child's own passport to, same
  // documented gap as COVER_STAFF's class scoping) and PLATFORM_ADMIN (covered by the
  // `...PERMISSIONS` spread). `evidence-pack:read` is the "School Evidence Pack" row; there is
  // no persisted artifact yet (no blob storage in this codebase), so generating and reading one
  // are the same call — see src/modules/evidence-pack. `adhd-feedback:write:own`/`:class` split
  // the same way goals do, because the matrix grants ADHD titration feedback to the same roles.
  'passport:read',
  'evidence-pack:read',
  'adhd-feedback:write:own',
  'adhd-feedback:write:class',
  // Whole-Child Compass (NeuroNestle M3.1 — NEURONESTLE_PLAN.md §3/§6). Split the same way
  // goals are: `compass:read:own` (PARENT, under `/v1/compass`) and `compass:read:class`
  // (SENCO_ADMIN/PRACTICE_LEAD/TEACHER_TA, under `/v1/children/:childId/compass`). The §3
  // matrix also grants COVER_STAFF a "summary" view and CHILD a "self, simplified" view, but
  // both are withheld this milestone for the same documented gaps as `passport:read`:
  // COVER_STAFF has no "today" rota entity to scope a child to, and CHILD has no
  // self-pairing to scope "self" to. Revisit once either entity ships.
  'compass:read:own',
  'compass:read:class',
  // Revised reporting (NeuroNestle M3.2 — NEURONESTLE_PLAN.md §3/§6). Four role-scoped
  // reports over the same quick-log/goal/review/teacher-assignment data the rest of M2/M3
  // already collects — no new fields, no AI, same placeholder-pending-sign-off status as
  // the Compass scoring. `report:bias` and `report:tts` are school-wide only
  // (SENCO_ADMIN/PRACTICE_LEAD); `report:load` and `report:fourcircle` are split own/class
  // the same way goals/compass are, because the §3 matrix grants a narrower "own" scope to
  // a different role than the school-wide one (TEACHER_TA for load, PARENT for four-circle).
  'report:bias',
  'report:load:own',
  'report:load:school',
  'report:tts',
  'report:fourcircle:own',
  'report:fourcircle:class',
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
    'log:write',
    'strategy:read',
    'goal:write:own',
    'review:write:class',
    'passport:read',
    'evidence-pack:read',
    'adhd-feedback:write:own',
    'compass:read:own',
    'report:fourcircle:own',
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
    'log:write',
    'strategy:read',
    'goal:write:class',
    'review:write:class',
    'passport:read',
    'evidence-pack:read',
    'adhd-feedback:write:class',
    'compass:read:class',
    'report:bias',
    'report:load:school',
    'report:tts',
    'report:fourcircle:class',
  ],
  [Role.TEACHER_TA]: [
    ...SELF_PERMISSIONS,
    'school:read:self',
    'child:read:class',
    'log:write',
    'strategy:read',
    'goal:write:class',
    'review:write:class',
    'passport:read',
    'adhd-feedback:write:class',
    'compass:read:class',
    'report:load:own',
  ],
  // COVER_STAFF holds `log:write` and `passport:read` per the §3 matrix, but has no child in
  // scope to use either on yet — same "no 'today' rota entity" gap ListMyClassService documents
  // for `child:read:class`.
  [Role.COVER_STAFF]: [
    ...SELF_PERMISSIONS,
    'school:read:self',
    'child:read:class',
    'log:write',
    'strategy:read',
    'passport:read',
  ],
  [Role.CHILD]: [...SELF_PERMISSIONS, 'school:read:self'],
  [Role.PRACTICE_LEAD]: [
    ...SELF_PERMISSIONS,
    'school:read:self',
    'school-member:read',
    'child:manage:school',
    'child:read:school',
    'strategy:read',
    'goal:write:class',
    'review:write:class',
    'passport:read',
    'evidence-pack:read',
    'adhd-feedback:write:class',
    'compass:read:class',
    'report:bias',
    'report:load:school',
    'report:tts',
    'report:fourcircle:class',
  ],
  [Role.PLATFORM_ADMIN]: [...PERMISSIONS],
};

export function roleHasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}
