# Role-Based Access Control (RBAC) & Permissions

This document defines the authorization model, decorator lifecycle, guard execution order, and the checklist for introducing new permissions in the NeuroNestle backend.

> [!NOTE]
> NeuroNestle (see `NEURONESTLE_PLAN.md`) dropped the AI/clinician/expert/messaging modules this
> document used to describe in detail (`ai-coaching`, `conversations`, `coaching`, `progress`,
> `care-plan`, `plans`, `appointments`, `call-logs`, `media`, `clinicians`, `experts`). The
> decision notes in §6 below now cover only permissions that still exist; the deleted ones'
> history lives in git, not here.

---

## 1. Authorization Model: Static Code-Based Map

NeuroNestle employs a **compile-time static role-to-permission mapping in code** (`src/common/authz/permissions.ts`). 

There are deliberately no dynamic RBAC database tables (`roles`, `permissions`, `role_permissions`) and no complex policy engines in this phase. The static map provides:
- **Zero Database Overhead**: Permission checks run synchronously in memory without database queries.
- **Compile-Time Type Safety**: Permissions are defined as a TypeScript `as const` tuple; invalid permission strings in `@Auth()` decorators fail type checking at compile time.
- **Auditable in Version Control**: All role permissions and capability grants are versioned in git history.

### The Canonical Mapping (`src/common/authz/permissions.ts`)

See `src/common/authz/permissions.ts` for the current, authoritative `PERMISSIONS` tuple and
`ROLE_PERMISSIONS` map — it is short enough now (post-NeuroNestle-cleanup) that duplicating it
here would just drift again. `CLINICIAN` and `EXPERT` are legacy `Role` enum values kept only
because deleting them needs a DB-validated migration (see the note at the top of this file); both
now hold `SELF_PERMISSIONS` only, since every module that used to grant them anything is gone.

---

## 2. Decorators Reference

| Decorator | Target | Effect |
|---|---|---|
| `@Public()` | Handler / Class | Skips `JwtAuthGuard` **and** `PermissionsGuard`. Route is publicly accessible. |
| `@Auth(...perms)` | Handler | Marks route authenticated + requires specified permissions. Automatically configures OpenAPI Bearer security and 401 response documentation. |
| `@RequirePermissions(...perms)` | Handler | Attaches permission metadata without OpenAPI swagger side-effects. |
| `@CurrentUser()` | Parameter | Extracts the authenticated user object (`id`, `email`, `role`, `status`) attached by `JwtAuthGuard`. |

> [!NOTE]
> Every route handler must have an explicit security annotation (`@Public()` or `@Auth(...)`). Handlers missing both fail the automated security guard (`test/rbac-route-coverage.e2e-spec.ts`).

---

## 3. Guard Execution Order

Guards are registered as `APP_GUARD` providers in `app.module.ts` and execute in strict sequential order:

```
Incoming Request
  │
  ├─ 1. ThrottlerGuard (Rate Limiting)
  │     Evaluates request count against IP limits.
  │
  ├─ 2. JwtAuthGuard (Authentication)
  │     1. Skips if handler has @Public().
  │     2. Verifies Bearer JWT signature and TTL.
  │     3. Re-reads account status from PostgreSQL (indexed PK lookup).
  │     4. Rejects immediately if user row is deleted or status != ACTIVE.
  │     5. Attaches AuthenticatedUser to request.user.
  │
  └─ 3. PermissionsGuard (Authorization)
        1. Skips if handler has @Public() or requires no permissions.
        2. Checks each required permission against roleHasPermission(user.role, perm).
        3. Throws 403 INSUFFICIENT_PERMISSIONS if any permission is missing.
```

---

## 4. How to Add a Permission (Checklist)

Whenever a new protected endpoint or use-case is introduced, follow this 4-step checklist:

### Step 1: Naming Convention
Permissions follow the format: `resource:action[:scope]`, all lowercase, colon-separated:
- `resource`: Domain entity in kebab-case (e.g. `clinician`, `child-profile`, `user`).
- `action`: Verb describing the operation (e.g. `list`, `read`, `review`, `create`, `deactivate`).
- `scope` *(optional)*: Use `:self` only when the same action exists at both a self-service scope and an administrative/broad scope (e.g. `user:read:self` vs future `user:read:any`).

### Step 2: Declare in `PERMISSIONS`
Add the string literal to the `PERMISSIONS` tuple in `src/common/authz/permissions.ts`:
```typescript
export const PERMISSIONS = [
  // ... existing permissions
  'child-profile:create',
] as const;
```
Because the tuple is `as const`, the `Permission` TypeScript type updates automatically.

### Step 3: Grant in `ROLE_PERMISSIONS`
Assign the new permission to each role permitted to perform it in `ROLE_PERMISSIONS`:
- Use `SELF_PERMISSIONS` for actions common to all self-service roles (`PARENT`, `CLINICIAN`, `ADMIN`).
- Note: `ADMIN` spreads `...PERMISSIONS`, automatically receiving all declared permissions unless explicitly restricted.

### Step 4: Gate the Controller Handler
Annotate the controller handler with `@Auth('<permission>')`:
```typescript
@Post()
@Auth('child-profile:create')
@ApiOperation({ operationId: 'childProfileCreate', summary: 'Create a child profile' })
async create(...) { ... }
```

---

## 5. RBAC vs. Data Ownership

> [!IMPORTANT]
> **Data ownership is enforced in the service, NOT in the guard.**
> 
> The `PermissionsGuard` only verifies coarse-grained capabilities: *"Does a user with role PARENT have permission to update a child profile?"*
> 
> Fine-grained ownership (*"Is this specific child profile linked to this parent's account?"*) must be verified inline within the domain service:
> 1. Load the resource from PostgreSQL via `PrismaService`.
> 2. Compare the resource's owner ID with `currentUser.id`.
> 3. If they do not match, throw:
>    ```typescript
>    throw new ForbiddenException({
>      code: 'FORBIDDEN',
>      message: 'You do not have permission to access this resource',
>    });
>    ```

---

## 6. Decision notes

### `child:read` (Phase 4) — first role-diverging grant

Until Phase 4, `ROLE_PERMISSIONS` only ever added self-service permissions equally to
`PARENT`/`CLINICIAN` (via `SELF_PERMISSIONS`) plus `ADMIN`'s unconditional
`...PERMISSIONS` spread. `child:read` is the first permission granted to `PARENT` and
`CLINICIAN` individually for different reasons — a parent reads their **own** child, a
clinician reads a child they're **assigned to** — while `ADMIN` reads any child
unconditionally.

The guard only checks that the caller's role holds `child:read` at all. The actual
scoping happens in `GET /v1/children/{id}`'s service:
- `PARENT` → `child.parentId === currentUser.id`, else `403 FORBIDDEN`.
- `CLINICIAN` → a live `ClinicianChildAssignment` row for `(currentUser.id, child.id)`
  exists, else `403 FORBIDDEN`.
- `ADMIN` → no check.

This is a single existence/equality check per role — the same shape as the existing
"compare owner id to current user" pattern in §5, just checking a join-table row
instead of a direct FK. It does **not** trigger the `@casl/ability` migration note in
§7: that trigger is for genuinely compound/attribute conditions (e.g. "only if the
assignment is still active AND made within the last year"), not a single row lookup.

### `GET /v1/children` (`child:read`) — query-filter scoping, not an existence check

Added after Phase 7, closing a gap every prior phase individually deferred: nothing
let a `PARENT` discover its own child's id without already holding an id out-of-band.
Reuses `child:read` (no new permission) — a `WHERE` filter rather than a per-row check:
- `PARENT` → `where: { parentId: currentUser.id }`.
- `ADMIN` → unfiltered.

### `user:manage-status` (Phase 8) — new ADMIN-only permission, one grant covers two state transitions

`user:manage-status`
covers both `POST /v1/users/{id}/suspend` and `POST /v1/users/{id}/reactivate` rather
than minting one permission per transition. Granted only to `ADMIN` (not spread into
`SELF_PERMISSIONS`). Ownership/self-protection is enforced in
`SuspendUserService`, not the guard: suspending your own account is
`409 CANNOT_SUSPEND_SELF`, checked before the target row is even loaded, to prevent an
admin from locking themselves out. Suspend is valid from `ACTIVE`/`INVITED`;
reactivate is valid from `SUSPENDED`/`DEACTIVATED` — an invalid source status is
`409 INVALID_STATUS_TRANSITION`. Both are idempotent when the target is already in
the destination status (`200` + current state, not an error). Suspend calls
`RefreshTokenService.revokeAllForUser`, the same call `DeactivateService` already
makes — combined with `JwtAuthGuard` re-reading status on every request (§3 above),
this cuts off a suspended user's *existing* access token on its very next use, not
just future logins/refreshes.

### `POST /v1/auth/change-password` (Phase 8) — new self-scope permission, lives in `auth` not `users`

`user:change-password:self` joins `SELF_PERMISSIONS` (granted equally to
`PARENT`/`CLINICIAN`/`ADMIN`, same as `user:deactivate:self`). The route itself lives
in the `auth` module alongside `forgot-password`/`reset-password` — the same module
already owns every other password-mutation code path — even though every other `auth`
route is `@Public()`; this is the first authenticated route in that module. It reuses
`reset-password.service.ts`'s exact shape (verify → hash → persist →
`refreshTokens.revokeAllForUser`) and the existing `401 INVALID_CREDENTIALS` code
(same vocabulary as `login.service.ts`), not a new one. Covered by the existing
`/v1/auth/*` 5 req/60s throttle automatically — no new config.

### `user:list` (Phase 8) — new ADMIN-only permission, general directory across every role

The general admin directory across every role, covering both `GET /v1/users` and
`GET /v1/users/{id}` (same one-permission-two-routes precedent as `user:manage-status`
above). `UserSummaryDto`/`UserDetailDto` are new DTOs, not a reuse of `UserProfileDto`
(the self-service `get-me` shape) — deliberately, to avoid over-exposing self-only
fields to a response shape not designed for admin oversight. No ownership branch
needed; the guard alone restricts both routes to `ADMIN`.

### `admin-summary:read` (Phase 8) — new ADMIN-only permission, the one genuinely new module

`GET /v1/admin/summary` returns a fixed flat shape (§3 row 12 of plan 0008) — six
independent `COUNT` queries against already-indexed columns, not a generic analytics
endpoint. `src/modules/admin/` is the one genuinely new module this phase adds; it
owns no domain's writes, only reads across domains via `PrismaService` directly, same
"no repository layer" convention as every other feature module. No ownership branch
needed; the guard alone restricts it to `ADMIN`.

**Account lifecycle rules enforced in services, not the guard (general, apply to every role):**

- Suspending or self-deactivating a user consumes their outstanding `ACCOUNT_SETUP`
  tokens, and `complete-account-setup` requires `status = INVITED` — a suspended invitee
  cannot re-activate themselves with an old link.
- Reactivating a user with no password (suspended while `INVITED`) restores `INVITED`,
  not `ACTIVE`; the admin then resends the invitation.

### `job:read` / `job:manage` (Phase 11) — new ADMIN-only permissions, plus the one `@Public()` machine route

`GET /v1/admin/jobs(/{id})` needs `job:read`; `POST /v1/admin/jobs/{id}/requeue` and
`POST /v1/admin/jobs/run-due` need `job:manage`. Both are granted to `ADMIN` only (via the
`...PERMISSIONS` spread — never added to a non-admin role). No ownership branch: the guard
alone restricts them. Job payloads carry no secrets by construction, so the admin view
includes `payload`; the internal `lockedBy` instance id is not exposed.

**Documented exception to "every handler has an `@Auth`":** `POST /v1/jobs/run-due` (machine
trigger for an external cron/pinger) is `@Public()` **plus** `JobsTokenGuard`, which compares
the `X-Jobs-Token` header to `JOBS_RUN_TOKEN` in constant time. There is no user to
authenticate. Unset `JOBS_RUN_TOKEN` (the default) → the route returns `404`; a wrong or
missing header → `401 INVALID_JOBS_TOKEN`. The global throttler still applies.

### `consent:*` (Phase 12)

- `consent:read` (PARENT, ADMIN) and `consent:manage:self` (PARENT). **Clinicians are
  deliberately excluded** from consent (least privilege; add later if a screen needs it).
  Scoping is in the service: a PARENT must be the child's own parent. `ADMIN` holds
  `consent:manage:self` through the `...PERMISSIONS` spread, but the grant/withdraw
  services reject any caller who is not the child's parent (`403 FORBIDDEN`) — consent is
  the parent's own record, so admin can read but not alter it.

### Parent-app integration permissions (Phase 17)

| Permission | Roles | Where scope is enforced |
|---|---|---|
| `user:update:self` | every role | self only (`PATCH /users/me` takes the caller's id) |
| `child:update:self` | PARENT | service: caller must be the child's parent (ADMIN reaches the permission via the spread but is refused) |
| Preferences (`GET`/`PATCH /users/me/preferences`) | every role | self only; read uses `user:read:self`, write uses `user:update:self` |

### `user:impersonate` (Phase 19, TEMPORARY testing aid) — ADMIN acts as a PARENT

- `POST /v1/users/{id}/impersonate` returns a bearer token that acts as the parent. It exists so the owner can try
  parent features from the admin site while there is no parent app build to test with.
  **Remove it before real families use the app** (delete `src/modules/admin/features/impersonate-user/`, the
  `imp` claim handling in `JwtAuthGuard`, `IMPERSONATION_BLOCKED_PERMISSIONS`, the permission and the two env keys).
- ADMIN only (through the spread; no other role holds it). It is **inert unless `IMPERSONATION_ENABLED=true`**: the
  route is a 404 `IMPERSONATION_DISABLED`, and tokens already minted are rejected as `INVALID_TOKEN`.
- Target: an `ACTIVE` `PARENT` only (never another admin).
- The token has an `imp` claim (the admin's id), lives `IMPERSONATION_TTL_MIN` minutes (default 60) and has **no
  refresh token**. `JwtAuthGuard` re-checks on every request that the minting admin is still an `ACTIVE` ADMIN, so
  deactivating the admin ends the session at once.
- An impersonated session is otherwise the parent (it passes every parent service check, including the ones that
  refuse ADMIN). It may not change the password or deactivate the account (`IMPERSONATION_RESTRICTED`), and cannot
  mint another token.
- Audit: each token issued is a `warn` log line with the admin id and the target id (no database table: temporary).
  Messages the admin sends as the parent are stored as the parent's own (`sender = PARENT`).

### NeuroNestle schools and school membership (M1.2) — new role-scoped, not role-only, grants

- `school:manage` / `school:read` (onboard/list schools) are PLATFORM_ADMIN only, through the spread.
- `school:read:self` is every school-scoped role's "which school(s) am I in" lookup — the primitive
  the mobile `useRole()` hook reads to route between the legacy parent app and the NeuroNestle
  school shell. No ownership check needed: it only ever returns the caller's own `SchoolUser` rows.
- `school-member:manage` / `school-member:read` cross a role boundary that isn't self-evident from
  the permission name alone: PLATFORM_ADMIN holds them unconditionally, but SENCO_ADMIN holds the
  *same* permission string scoped to **only schools where they themselves hold a `SENCO_ADMIN`
  `SchoolUser` row** — enforced in `AddSchoolMemberService.assertCallerCanManage` /
  `ListSchoolMembersService`, not the guard. A `SchoolUser` row scopes *which* school a role-holder
  belongs to; it does not itself grant the role (the target user's global `User.role` must already
  equal the role being assigned — see the service's doc comment).
- `school-member:read` (read only, not `:manage`) is also held by PRACTICE_LEAD, scoped the same
  way but to schools where they hold a `PRACTICE_LEAD` `SchoolUser` row — added in M1.3 so a
  Practice Lead can list a school's staff to pick a teacher when assigning one to a child
  (`ListSchoolMembersService`, same `if` as the SENCO_ADMIN check above). They never hold
  `school-member:manage`: inviting/removing staff stays SENCO_ADMIN's job.
- `POST /schools/{id}/members/invite` (`InviteSchoolMemberService`, same `school-member:manage`
  permission and the same duplicated ownership check as `AddSchoolMemberService`) is the by-email
  counterpart to `POST /schools/{id}/members`: for the common case where the caller doesn't
  already know the target's `userId`. Only `INVITABLE_SCHOOL_ROLES` (SENCO_ADMIN, TEACHER_TA,
  COVER_STAFF, PRACTICE_LEAD — not CHILD, which has no account/login flow yet) may be invited this
  way, else `409 ROLE_NOT_INVITABLE`. An unknown email creates an `INVITED` `User` and queues the
  same account-setup email clinicians/experts get (`InvitationService`, moved in M1.2's admin-UI
  slice from `clinicians/shared` to `auth/shared` since it was already role-agnostic and other
  domains now need it — see its doc comment). An email that already has an account is attached to
  the roster immediately with no email sent (this is also how a PRACTICE_LEAD picks up a second
  school); its `User.role` must already match the invited role, else `409 ROLE_MISMATCH` — same
  "a `SchoolUser` row scopes, but never grants, a role" invariant as `AddSchoolMemberService`.

### NeuroNestle child profiles, teacher assignment and the consent matrix (M1.3)

- `child:manage:school` / `child:read:school` are held by both `SENCO_ADMIN` and `PRACTICE_LEAD` —
  the same permission strings, two different scopes, enforced in
  `assertCanManageSchoolChildren` (`src/modules/schools/shared/assert-school-child-access.ts`):
  SENCO_ADMIN only for schools where they hold a `SENCO_ADMIN` `SchoolUser` row (one school at a
  time, same shape as `school-member:manage` above); PRACTICE_LEAD for **every** school where they
  hold a `PRACTICE_LEAD` `SchoolUser` row (a Practice Lead holds one such row per school they work
  across — see `School`'s doc comment in `schema.prisma`). PLATFORM_ADMIN reaches both
  unconditionally through the spread, with no `SchoolUser` row of its own.
- `child:manage:school` covers three actions that all share the same "can this caller manage this
  child's school" check: creating a child at a school (`POST /v1/schools/{id}/children`), and
  assigning/reading a `TeacherChildAssignment` for one of that school's children
  (`POST /v1/children/{id}/teachers`). A target `TEACHER_TA` must hold a `SchoolUser` row at the
  *same* school as the child being assigned — the same "target role must already match, and must
  belong to this school" check as `AddSchoolMemberService`, reused here as
  `assertTeacherBelongsToSchool`.
- `child:read:class` is held by both `TEACHER_TA` and `COVER_STAFF`, but `ListMyClassService`
  deliberately returns an empty list for `COVER_STAFF` in M1: "today's cover" has no rota/schedule
  entity yet (that's M2 territory), so there is nothing to scope a cover-staff member's view to.
  Granting the permission now (rather than withholding it) keeps the route's shape ready for M2 to
  fill in without another permission-boundary change.
- The consent matrix (`ChildConsentGrant`, one row per child × `ConsentCategory`) deliberately
  reuses the **existing** `consent:manage:self` / `consent:read` permissions (Phase 12) rather than
  introducing new ones — granting/withdrawing a sharing-category consent is the same "only the
  child's own PARENT may write; PARENT + ADMIN may read" shape as the existing `MediaConsent` grant/
  withdraw/get, just generalised from one fixed category (media) to five
  (`QUICK_LOGS`/`STRATEGIES`/`GOALS`/`REVIEWS`/`PASSPORT`). See
  `GrantCategoryConsentService`/`WithdrawCategoryConsentService`/`GetConsentMatrixService`, which
  mirror `GrantConsentService`/`WithdrawConsentService`/`GetConsentService` almost line for line.
  Nothing consumes a grant yet (M1 output: "consent matrix stored but not yet consumed") — no
  service outside the `consents` module reads `ChildConsentGrant` this milestone.

## 7. Future Migration Path to `@casl/ability`

The static map is intentionally designed as a strict subset of CASL. When business rules require **dynamic attribute-based conditions** (e.g., *"A clinician may read a session report only if the child is in their active caseload"*):

1. Keep `PERMISSIONS` as the action vocabulary.
2. Replace `ROLE_PERMISSIONS` with a CASL `AbilityFactory` (`createForUser(user)`).
3. Seed the `AbilityFactory` with the existing static grants so zero existing behavior regresses.
4. Update `PermissionsGuard` to evaluate `ability.can(action, subject)` where dynamic condition evaluation is needed.
5. All controller `@Auth('...')` decorators remain completely unchanged.
