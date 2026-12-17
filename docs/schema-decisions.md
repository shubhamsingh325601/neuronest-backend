# Schema Decisions (ADR)

Source of truth: `prisma/schema.prisma`. PostgreSQL 16, all tables `@@map`-ed to `snake_case`, all primary keys UUIDv4 (`@db.Uuid`).

This document serves as the **Architecture Decision Record (ADR)** explaining the *why* behind individual tables, columns, constraints, and cryptographic choices.

> [!NOTE]
> For general database normalization rules, JSONB conventions, Docker Compose containerization, and Prisma migration workflows (`migrate dev` vs `deploy`), see [`database-and-docker.md`](database-and-docker.md).

---

## Enums

| Enum | Values | Notes |
|------|--------|-------|
| `Role` | `PARENT`, `CLINICIAN`, `ADMIN`, `EXPERT` | New users are always `PARENT`. `CLINICIAN` / `EXPERT` are created by an admin; `ADMIN` is seeded. `EXPERT` (Phase 19) is read-only on assigned children and chats with parents. |
| `UserStatus` | `ACTIVE`, `SUSPENDED`, `DEACTIVATED`, `INVITED` | Only `ACTIVE` may authenticate. `SUSPENDED` is admin-driven (later phase); `DEACTIVATED` is user-driven self-exclusion; `INVITED` is a provisioned account (clinician created by an admin) that cannot log in until its owner completes account setup. |
| `VerificationTokenType` | `EMAIL_VERIFICATION`, `PASSWORD_RESET`, `ACCOUNT_SETUP` | Discriminator on the single verification-token table. `ACCOUNT_SETUP` shares the `PASSWORD_RESET` shape (opaque 32-byte token, link-delivered). |
| `VerificationChannel` | `EMAIL` | Present now so adding `SMS` / `AUTHENTICATOR` later is a value, not a migration of shape. |
| `MediaType` | `PHOTO`, `VIDEO` | What kind of asset a `Media` row is. |
| `MediaStatus` | `PENDING`, `UPLOADED`, `FAILED` | `PENDING` on ticket creation; `confirm` moves it to a terminal state — see `Media` below. |
| `MediaProvider` | `CLOUDINARY` | Single value today — the column exists so a second storage backend (e.g. S3) is a value, not a migration, per the provider-agnostic `MediaStorageService` abstraction (`src/common/media-storage/`). |
| `PlanTemplateStatus` | `DRAFT`, `PUBLISHED`, `ARCHIVED` | `DRAFT` while admin is authoring days; `PUBLISHED` is a one-way gate — only a `PUBLISHED` template can be assigned to a child; `ARCHIVED` is a future "retire this template" state, not yet reachable via any endpoint this phase. |
| `PlanStatus` | `ACTIVE`, `COMPLETED`, `ARCHIVED` | At most one `ACTIVE` `Plan` per child, enforced by a partial unique index (see `Plan` below). `COMPLETED`/`ARCHIVED` are both terminal; transitioning between them is `409 PLAN_ALREADY_FINAL`. |
| `PlanOrigin` | `MANUAL`, `AI` | Always `MANUAL` this milestone — the column exists so a future AI-generated-plan pipeline is a value, not a migration. No `AI`-origin code path exists yet. |

## `PlanTemplate` / `PlanTemplateDay` (`plan_templates` / `plan_template_days`) — Phase 6

Admin-owned reusable coaching content library. A template's days are authored **nested,
in one request** (`POST /v1/plan-templates` with a `days[]` body) — editing days after
creation is out of scope this phase; a `DRAFT` template with wrong content is deleted
and recreated, not patched. No template versioning: publishing is a one-way gate, and a
`PUBLISHED` template's days can never change through this API.

`PlanTemplate`:

| Field | Type | Notes |
|-------|------|-------|
| `id` | uuid PK | |
| `title` | string | |
| `description` | string? | |
| `status` | `PlanTemplateStatus` default `DRAFT` | |
| `createdById` | uuid FK → `User` | `onDelete: Restrict` — same audit-trail reasoning as every other `Restrict` FK in this domain (`ClinicianChildAssignment.assignedByAdminId`, `Media.uploadedById`). |
| `createdAt` / `updatedAt` | DateTime | |

`PlanTemplateDay`:

| Field | Type | Notes |
|-------|------|-------|
| `id` | uuid PK | |
| `planTemplateId` | uuid FK → `PlanTemplate` | `onDelete: Cascade` — a day has no meaning outside its template. |
| `dayNumber` | int | Caller-supplied, validated as a contiguous `1..N` set at create time (service-level, not DB-level). |
| `title` | string | |
| `instructions` | string (text) | |

Constraint: `@@unique([planTemplateId, dayNumber])`.

**Intentionally not modeled yet:** no partial-unique-index enforcement of the
`1..N`-contiguous invariant (service-layer only, same deliberate-simplification
reasoning as everywhere else in this domain), no day edit/delete endpoints, no template
deletion flow (hence `Plan.planTemplateId`'s `Restrict` FK below).

## `Plan` (`plans`) — Phase 6

A `PlanTemplate` assigned to a specific child, tracking its lifecycle. "At most one
`ACTIVE` `Plan` per child" is enforced by the partial unique index
`plans_one_active_per_child` (`"childId" WHERE status = 'ACTIVE'`), hand-written in
migration `20261004180000_plans_one_active_per_child` because Prisma cannot express
partial indexes (plan 0009 B-6). The service's pre-check is the friendly fast path;
a concurrent assign that loses the race hits `P2002`, mapped to
`409 PLAN_ALREADY_ACTIVE`. The migration aborts if duplicate ACTIVE plans already exist.
Do not drop the index when authoring later migrations (the comment on `model Plan`
says so); `prisma migrate diff` against the schema stays empty.

| Field | Type | Notes |
|-------|------|-------|
| `id` | uuid PK | |
| `childId` | uuid FK → `Child` | `onDelete: Cascade`. |
| `planTemplateId` | uuid FK → `PlanTemplate` | `onDelete: Restrict` — no template-deletion flow exists; a template with plans referencing it must not disappear out from under them. |
| `status` | `PlanStatus` default `ACTIVE` | `ACTIVE` → `COMPLETED`/`ARCHIVED` via action endpoints (`POST /v1/plans/{id}/complete`, `.../archive`), both idempotent in their own target state, `409 PLAN_ALREADY_FINAL` transitioning between the two terminal states. |
| `origin` | `PlanOrigin` default `MANUAL` | See enum note above. |
| `startDate` | `Date` (`@db.Date`) | Anchors the "Today's Focus" day-offset computation — `dayNumber = floor((today - startDate) / 1 day) + 1`, UTC date-only arithmetic, no per-child timezone support this phase. |
| `createdById` | uuid FK → `User` | `onDelete: Restrict`, same audit-trail reasoning as above. |
| `createdAt` / `updatedAt` | DateTime | |

Index: `@@index([childId])` — every "this child's plans" lookup (assignment-invariant
check, Today's Focus) is by `childId`.

**Intentionally not modeled yet:** no plan deletion, no general plan-history list
endpoint (only "today's focus" is scoped this phase), no weekly/monthly
goal-tracking/achievement/reporting tables (flagged out-of-scope in
[plan 0006](plans/0006-phase-6-plan-domain.md) §1).

## `PlanNote` (`plan_notes`) — Phase 6

Append-only clinician-to-clinician coordination thread on a `Plan` — "what other
clinicians suggested," not a parent-facing feature. Readable by an assigned
`CLINICIAN` and `ADMIN` only, **not** `PARENT` (a real, non-obvious scoping choice —
see `docs/rbac.md`'s decision notes). No edit/delete (matches the "working paper"
framing); no notification/email when a note is left.

| Field | Type | Notes |
|-------|------|-------|
| `id` | uuid PK | |
| `planId` | uuid FK → `Plan` | `onDelete: Cascade`. |
| `authorId` | uuid FK → `User` | `onDelete: Restrict`, same audit-trail reasoning as above. |
| `note` | string (text) | |
| `createdAt` | DateTime | List endpoint sorts `(createdAt asc, id asc)` — oldest-first, unlike every other list in this codebase, because a thread reads chronologically. |

Index: `@@index([planId])` — every "this plan's notes" list query is by `planId`.

## `MonthlyCallLog` (`monthly_call_logs`) — Phase 7

Records that a clinician made their monthly check-in call with a child's parent — the
fact that a call happened, not a scheduling/reminder system for when the next one is
due (out of scope this phase, see [plan 0007](plans/0007-phase-7-monthly-call-log.md)
§2). Append-only, same "working paper" framing as `PlanNote` — no edit/delete. Readable
by an assigned `CLINICIAN` and `ADMIN` only, **not** `PARENT` — same non-obvious
scoping shape as `PlanNote`, see `docs/rbac.md`'s decision notes.

| Field | Type | Notes |
|-------|------|-------|
| `id` | uuid PK | |
| `childId` | uuid FK → `Child` | `onDelete: Cascade`. |
| `clinicianId` | uuid FK → `User` | The clinician who logged the call. `onDelete: Restrict`, same audit-trail reasoning as every other "who did this" FK in this domain (`Media.uploadedById`, `Plan.createdById`, `PlanNote.authorId`). |
| `calledAt` | `DateTime` (full timestamp, not `@db.Date`) | Unlike `Child.dateOfBirth` / `Plan.startDate`, a phone call happens at a specific moment — the time component is worth keeping. No validation that it isn't in the future — a deliberate simplification. |
| `notes` | string? | Optional free-text caller-supplied note about the call. |
| `createdAt` | DateTime | |

Index: `@@index([childId])` — the list-call-history query is by `childId`, sorted
`(calledAt desc, id desc)` — newest-first, matching every other list in this codebase
except `PlanNote`'s (see above).

**Intentionally not modeled yet:** no single-log-by-id `GET` (only the child's full
call history list is an MVP screen), no edit/delete, no reminder/scheduling table for
when the next call is due.

## `User` (`users`)

| Field | Type | Notes |
|-------|------|-------|
| `id` | uuid PK | |
| `email` | string, **unique** | Normalised `.toLowerCase().trim()` before every write/lookup. The unique index is the enumeration guard — signup on an existing verified email returns 409 without confirming which. |
| `passwordHash` | string? | argon2id. Never selected into any response DTO. **Nullable** since Phase 3: an `INVITED` clinician has no password until account setup completes — a genuine absence, not a placeholder. Only `ACTIVE` users authenticate, and login/refresh never run for `INVITED`, so no code path reads a null hash. |
| `name` | string | |
| `role` | `Role` default `PARENT` | |
| `status` | `UserStatus` default `ACTIVE` | |
| `emailVerifiedAt` | DateTime? | Null until the 6-digit code is accepted. Login requires non-null. |
| `lastLoginAt` | DateTime? | Set on every successful login. |
| `selfExcludedAt` | DateTime? | Set alongside `status = DEACTIVATED`. Kept distinct from `updatedAt` so "when did the user choose to leave" survives later profile edits. |
| `createdAt` / `updatedAt` | DateTime | `@default(now())` / `@updatedAt` |

Relations: `refreshTokens[]`, `verificationTokens[]`, both `onDelete: Cascade`.

## `RefreshToken` (`refresh_tokens`)

| Field | Type | Notes |
|-------|------|-------|
| `id` | uuid PK | |
| `userId` | uuid FK → `User` (cascade) | |
| `tokenHash` | string, **unique** | SHA-256 hex of the opaque 32-byte token. The plaintext is returned to the client once and never stored. |
| `expiresAt` | DateTime | `REFRESH_TOKEN_TTL_DAYS` from issue. |
| `revokedAt` | DateTime? | Set on rotation, logout, password reset, or deactivation. |
| `createdAt` | DateTime | |

Index: `@@index([userId])` — every revoke-all and cleanup query is by user.

**Why opaque, not a JWT:** a refresh token must be individually revocable and its reuse
must be detectable. A stateless JWT is neither without a denylist, at which point it is
just a worse version of a table. Rotation on every `/auth/refresh` plus "reuse of a
revoked token revokes the entire family" gives theft detection for free. Only the hash
is stored, so a database leak does not yield usable tokens.

## `VerificationToken` (`verification_tokens`)

One table backs **both** email verification (D4) and password reset (D5).

| Field | Type | Notes |
|-------|------|-------|
| `id` | uuid PK | |
| `userId` | uuid FK → `User` (cascade) | |
| `type` | `VerificationTokenType` | `EMAIL_VERIFICATION` or `PASSWORD_RESET`. |
| `channel` | `VerificationChannel` default `EMAIL` | |
| `tokenHash` | string | SHA-256 hex. For `EMAIL_VERIFICATION` it hashes a 6-digit numeric code; for `PASSWORD_RESET` / `ACCOUNT_SETUP` an opaque 32-byte token. |
| `attempts` | int default `0` | Incremented on each wrong `EMAIL_VERIFICATION` guess; the token is consumed once `EMAIL_VERIFICATION_MAX_ATTEMPTS` is hit. |
| `expiresAt` | DateTime | 10 min for email codes, 60 min for reset tokens, 72 h for account-setup tokens (all env-configurable — `EMAIL_VERIFICATION_TTL_MIN`, `PASSWORD_RESET_TTL_MIN`, `ACCOUNT_SETUP_TTL_HOURS`). |
| `consumedAt` | DateTime? | Single-use. Issuing a new token of a type first consumes any outstanding ones for that user+type. |
| `createdAt` | DateTime | `verifyEmailCode` picks the newest unconsumed, unexpired row. |

Indexes: `@@index([userId, type])` (issue / verify lookups), `@@index([tokenHash])`
(reset-link resolution, which has no user context).

**Why one table:** email verification, password reset, and account setup are the same
primitive — a hashed, expiring, single-use secret tied to a user, delivered over a
channel. Modelling them separately would duplicate the TTL/consume/attempt logic.
`ACCOUNT_SETUP` was added in Phase 3 as a third `type` value with **no schema change** —
exactly the extensibility this shape was built for. The `type` + `channel` columns make
the table extensible to MFA enrolment or login step-up later with **no schema rewrite**.

## `ClinicianProfile` (`clinician_profiles`) — Phase 10

Admin-visible profile for a `CLINICIAN` user, 1:1 with `User`.

| Field | Type | Notes |
|-------|------|-------|
| `id` | uuid PK | |
| `userId` | uuid, **unique**, FK → `users` | `onDelete: Cascade`. One profile per user. |
| `phone` / `specialisation` / `qualifications` / `licenseNumber` / `bio` | string? | All optional; the final field list is expected to grow. Admin-only visibility — parents never see profile data. |
| `createdAt` / `updatedAt` | DateTime | |

The row is optional: clinicians created before Phase 10 (via the old approve flow) have
none, `ClinicianDetailDto` returns nulls for them, and `PATCH /v1/clinicians/{id}`
upserts. Invitation timestamps are *derived* from the latest `ACCOUNT_SETUP`
`VerificationToken` — no column on `User`.

### Removed: `ClinicianApplication` / `ClinicianApplicationStatus`

Dropped in Phase 10 (migration `drop_clinician_applications`). The public
unauthenticated application flow had no consumer and a second clinician-creation path
would have drifted; clinician interest is lead data kept outside this backend. The
code remains in git history. Staging only — no data was preserved.

## `Child` (`children`) — Phase 4

The central Core Care Domain subject. A child never authenticates — no `email`,
`passwordHash`, or auth fields on this table.

| Field | Type | Notes |
|-------|------|-------|
| `id` | uuid PK | |
| `parentId` | uuid FK → `User`, **unique**, nullable | DB-enforces the locked business rule "exactly one child per parent" from the child side — a parent cannot own a second `Child` row. `onDelete: Cascade`. **Nullable since NeuroNestle M1.3**: a child added by a school (SENCo/Practice Lead/platform admin — see below) has no parent account yet; the rule above still holds whenever it *is* set. |
| `schoolId` | uuid FK → `School`, nullable | **NeuroNestle M1.3.** Set when the child was added by a school rather than self-registered by a parent; null for every legacy/parent-created child. `onDelete: Cascade`. A child is never both self-registered and school-added in M1 — the two creation paths are mutually exclusive (`POST /v1/children` vs `POST /v1/schools/{id}/children`) — so `parentId` and `schoolId` are not both set on the same row yet. Linking an existing parent-owned child to a school, or inviting a parent for a school-added child, is M2+ (no screen needs it this milestone). |
| `name` | string | |
| `dateOfBirth` | `Date` (`@db.Date`, no time component) | A birthdate has no meaningful time-of-day. |
| `createdAt` / `updatedAt` | DateTime | |

## `TeacherChildAssignment` (`teacher_child_assignments`) — NeuroNestle M1.3

Many-to-many join between `User` (`role = TEACHER_TA`) and `Child`, assigned by the
child's school SENCo-admin or Practice Lead. Mirrors `ClinicianChildAssignment` below
exactly, and is what a `TEACHER_TA`'s `child:read:class` permission scopes against
(`docs/rbac.md`).

| Field | Type | Notes |
|-------|------|-------|
| `id` | uuid PK | |
| `teacherId` | uuid FK → `User` | `onDelete: Cascade`. |
| `childId` | uuid FK → `Child` | `onDelete: Cascade`. |
| `assignedById` | uuid FK → `User` | Audit-only — which SENCo/Practice Lead made the assignment. `onDelete: Restrict`, same rationale as `ClinicianChildAssignment.assignedByAdminId`. |
| `createdAt` | DateTime | |

Constraints: `@@unique([teacherId, childId])`, `@@index([childId])`. **Intentionally not
modeled yet:** no unassign/removal support (no screen needs it this milestone, same as
`ClinicianChildAssignment` at Phase 4).

## `ChildConsentGrant` (`child_consent_grants`) — NeuroNestle M1.3

The NeuroNestle "consent matrix" (`NEURONESTLE_PLAN.md` §M1.3): per child, per data
category, whether the parent has consented to that category being shared with the
child's school. **Nothing reads a grant yet** — M1's output is "consent matrix stored
but not yet consumed"; M2's sharing features (Voice Bridge, Child Passport, Evidence
Pack) are the intended future readers.

| Field | Type | Notes |
|-------|------|-------|
| `id` | uuid PK | |
| `childId` | uuid FK → `Child` | `onDelete: Cascade`. |
| `category` | `ConsentCategory` enum (`QUICK_LOGS` / `STRATEGIES` / `GOALS` / `REVIEWS` / `PASSPORT`) | Named after the M2/M3 feature each will gate. |
| `grantedById` | uuid FK → `User` | The granting parent. `onDelete: Restrict` — same audit rationale as `MediaConsent.grantedById`. |
| `grantedAt` | DateTime | Set on first grant and on every re-grant after a withdrawal. |
| `revokedAt` | DateTime? | Null while granted. |
| `updatedAt` | DateTime | |

Constraints: `@@unique([childId, category])`, `@@index([childId])`. **Deliberately not
append-only**, unlike `MediaConsent`: one mutable row is toggled in place rather than a
new row inserted per grant/withdraw, because nothing consumes a grant yet, so there is
no sharing decision to audit a history trail against. Revisit (append-only, like
`MediaConsent`) if a real M2 sharing feature needs one.

## `ClinicianChildAssignment` (`clinician_child_assignments`) — Phase 4

Many-to-many join between `User` (`role = CLINICIAN`) and `Child`. This single table
is what makes "a child may have multiple clinicians" and "a clinician may work across
multiple children" real, and it's the join every clinician-side ownership check
(media, plans, call logs, in later phases) will walk through.

| Field | Type | Notes |
|-------|------|-------|
| `id` | uuid PK | |
| `clinicianId` | uuid FK → `User` | `onDelete: Cascade` — no orphaned assignment rows if a clinician account is removed. |
| `childId` | uuid FK → `Child` | `onDelete: Cascade`. |
| `assignedByAdminId` | uuid FK → `User` | Audit-only — which admin made the assignment. `onDelete: Restrict`: no admin-deletion flow exists yet, and silently cascading an audit trail away if one is added later would be the wrong default. |
| `createdAt` | DateTime | |

Constraints: `@@unique([clinicianId, childId])` — the same clinician cannot be
assigned to the same child twice (re-assigning is a `409 CLINICIAN_ALREADY_ASSIGNED`,
not a silent no-op). `@@index([childId])` — every "who is assigned to this child"
lookup (ownership checks, future assignment listings) is by `childId`.

**Intentionally not modeled yet:** no unassign/removal support on the join (no MVP
screen needs it yet). No partial-unique-index enforcement beyond what's stated above.

## `Media` (`media`) — Phase 5

A photo/video a parent captures of their child. The backend never touches the binary —
the client uploads directly to the storage provider (Cloudinary today) using a signed
ticket this backend mints; this row is the durable record of that upload's lifecycle.

| Field | Type | Notes |
|-------|------|-------|
| `id` | uuid PK | Also used as the Cloudinary `public_id` — minted before the upload ticket, so the client's direct-to-provider upload and this row share an id from the start. |
| `childId` | uuid FK → `Child` | `onDelete: Cascade`. |
| `uploadedById` | uuid FK → `User` | The parent who created the upload ticket. `onDelete: Restrict` — same audit-trail reasoning as `ClinicianChildAssignment.assignedByAdminId` (Phase 4): no user-deletion flow exists yet. |
| `type` | `MediaType` | `PHOTO` or `VIDEO`, set at ticket creation — determines the Cloudinary `resource_type` used for both the signed upload and the later `verifyUpload` lookup. |
| `provider` | `MediaProvider` default `CLOUDINARY` | See enum note above. |
| `storageKey` | string | Opaque provider-shaped key (`MediaStorageService.createUploadTicket`'s return value) — the **only** storage detail this table ever stores. No Cloudinary-specific columns (no `publicId`/`folder`/`version` fields) — swapping providers later changes what's packed into this one string, not the schema. |
| `status` | `MediaStatus` default `PENDING` | `PENDING` → `UPLOADED`/`FAILED` via `POST /v1/media/{id}/confirm`, which is a terminal transition (re-confirming the same terminal status is a no-op; a conflicting one is `409`). |
| `mimeType` / `durationSeconds` / `sizeBytes` | string? / int? / int? | Client-self-reported at `confirm` time, only trusted once `MediaStorageService.verifyUpload` confirms the asset actually landed. Null while `PENDING` or on a `FAILED` confirm. |
| `context` | string? | Optional free-text caller-supplied note (e.g. what the clip is of) — not interpreted by this backend. |
| `createdAt` / `updatedAt` | DateTime | |

Index: `@@index([childId])` — every "this child's media gallery" list query
(`GET /v1/children/{childId}/media`) is by `childId`.

**Intentionally not modeled yet:** no thumbnail/transformation metadata beyond what
Cloudinary does by default, no soft-delete/deletion support (no MVP screen needs it
yet), no document/file-type registry beyond photo/video, no AI-pipeline persistence
(`AIModelRun`/`Embedding`/etc — that's a later, not-yet-scoped phase).

## `Job` (`jobs`) — Phase 11

One table is both the **transactional outbox** (the row commits in the same Prisma transaction as the business write) and the **queue**. Custom rather than pg-boss: pg-boss owns its own schema, runtime migrations and connection pool, relies on advisory locks, and cannot join the Prisma business transaction. Redis/BullMQ was ruled out on cost.

- `type` is plain `TEXT` validated against the in-code handler registry — a new job type needs no migration. `payload` is `JSONB` and **never contains a secret** (email jobs carry `{ userId }`; the handler mints the token at send time).
- `status` (`JobStatus`): `PENDING` → `RUNNING` → `SUCCEEDED` | `DEAD`. `attempts` increments at claim time (so a crash loop terminates); `lockedAt`/`lockedBy` fence completion; `dedupeKey` (nullable, unique) makes enqueue idempotent via `ON CONFLICT DO NOTHING`.
- Index `(status, priority DESC, runAt)` serves the claim query. A partial index on `PENDING` rows is an optional later refinement.
- Retention: `SUCCEEDED` rows older than `JOBS_SUCCEEDED_RETENTION_DAYS` (14) are pruned by the sweep (their `dedupeKey` becomes reusable); `DEAD` rows are kept until an admin requeues them. Columns are camelCase (no `@map`), matching every other table.

## Plan content (`plan_days`, `plan_sections`, `plan_template_sections`) — Phase 16

A plan **owns** its content: `AssignPlanService` copies the template's sections and days into `plan_sections`/`plan_days` inside the assign transaction (snapshot). `Plan.planTemplateId` stays for provenance only. Consequences: editing/cloning a template never changes an assigned plan; a clinician can tailor one child's plan (`updatedById`/`updatedAt` stamp the edit); a future AI plan writes the same rows. Published templates are immutable — change one by cloning to a new DRAFT.

**Why not EAV:** generic (entity, attribute, value) rows lose typing, NOT NULL/CHECK/FK enforcement and turn simple reads into pivots, and Prisma has no good support. Variable structure is modelled with ordinary section rows; truly free-form extras would go in JSONB.

Day numbers: templates require a contiguous 1..N; plans allow any 1..365 (days beyond the template are fine). Migration `backfill_plan_days` copies existing plans' template days (re-runnable via `ON CONFLICT DO NOTHING`).

## `ProgressEntry` (`progress_entries`) — Phase 13

Per-child **daily** progress (mood, behaviour, sleep minutes, short note), deliberately **independent of any plan**: a new parent can log before a clinician has sent a plan, and between plans. `planId` is a nullable informational stamp of the child's ACTIVE plan at first write (`ON DELETE SET NULL`, never changed on later edits); nothing depends on it.

- One row per child per day: `@@unique([childId, entryDate])`, so the write is an idempotent `PUT` upsert. `entryDate` is a `DATE` (no time/zone; D-15: no timezone behaviour yet). `@@index([childId, entryDate DESC])` serves the history list.
- Scores are individually nullable; the "at least one field" rule lives in the service. Ranges are enforced twice: DTO validation and hand-written `CHECK` constraints (`mood`/`behaviour` 1–5, `sleepMinutes` 0–1440, `note` ≤ 1000 chars). Prisma cannot model `CHECK`s — **do not drop them**; `migrate diff` shows no drift. The scales are provisional pending D-7, so changing one is a deliberate migration plus the constants in `progress.constants.ts`.
- The weekly summary is **computed on read** (no table): Monday–Sunday UTC, per-metric average/min/max over the days that logged it, and a `trend` of the combined mood+behaviour average vs the prior week.
- `createdById` is `ON DELETE RESTRICT` (actor stamp, like `PlanNote`); the child cascade removes entries.

## `AppointmentSlot` / `Appointment` (`appointment_slots`, `appointments`) — Phase 14

A clinician (or admin on their behalf) publishes **slots**; a parent books one, creating an **appointment**. Two tables rather than a status column on one: availability exists before any booking, and the booking carries the child and the booker.

- **`Appointment.slotId` is UNIQUE** — the database-enforced double-booking guard. Two concurrent bookings of one slot race to the insert; exactly one wins and the other gets `P2002`, mapped to `409 SLOT_ALREADY_BOOKED`. No application locking is needed.
- `@@unique([clinicianId, startsAt])` stops identical-start duplicates; the wider overlap rule is a service check. A GiST exclusion constraint (`btree_gist`) was rejected: only clinicians/admins publish, so concurrency is low and an extension is not worth it. Residual: two simultaneous publishers could create overlapping non-identical slots.
- All instants are UTC; no timezone logic (D-15 parked). No join link/provider columns (D-9 open) — a later migration adds nullable ones.
- `clinicianId`, `createdById`, `bookedById` are `ON DELETE RESTRICT` (actor/owner stamps, like `PlanNote`); deleting a child cascades its appointments.

## Migrations

`prisma/migrations/**` is generated by `npm run prisma:migrate` and committed. E2E
`global-setup.ts` runs `prisma migrate deploy` against `TEST_DATABASE_URL`.
