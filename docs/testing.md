# Testing Guide

This document outlines the testing philosophy, architectural patterns, execution workflows, and automated guardrails for the NeuroNestle backend.

---

## 1. Testing Philosophy

NeuroNestle follows a two-tier testing strategy designed for high confidence, fast feedback loops, and zero flaky tests:

1. **Unit Tests (Fast, Co-located, Zero DB)**: Validate business logic, edge cases, error code throws, and domain rules in isolation.
2. **End-to-End (E2E) Tests (Real Application, Local PostgreSQL)**: Validate full HTTP request lifecycles, authentication guards, database queries, transactions, and error envelopes.

```
┌─────────────────────────────────────────────────────────────┐
│                    E2E Tests (`test/`)                      │
│   Real Nest App + Local Docker Postgres + FakeEmailService   │
│   Tests full request/response lifecycle, guards, & queries   │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────┴──────────────────────────────┐
│                    Unit Tests (`src/`)                      │
│   Next to each service (`*.service.spec.ts`)                │
│   100% Mocked Prisma & Email; Zero network or DB access     │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Unit Testing (`src/**/*.spec.ts`)

Every service must have a corresponding `*.service.spec.ts` co-located in the same directory.

### Conventions
- **No Database Connection**: Unit tests must **never** connect to a database or network service.
- **Mock `PrismaService`**: Mock Prisma client methods using Jest functions:
  ```typescript
  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn((cb) => cb(mockPrisma)),
  };
  ```
- **Mock `EmailService`**: Mock the abstract `EmailService` provider (`{ sendEmail: jest.fn() }`).
- **Test Matrix per Service**:
  - Happy path execution.
  - Validation / precondition failures.
  - Explicit error handling: assert that the thrown `HttpException` contains the expected RFC 9457 `code` and HTTP status.

### Example Unit Spec Skeleton

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException } from '@nestjs/common';
import { PrismaService } from '@common/prisma/prisma.service';
import { EmailService } from '@common/email/email.service';
import { SignupService } from './signup.service';

describe('SignupService', () => {
  let service: SignupService;
  let prisma: typeof mockPrisma;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SignupService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: EmailService, useValue: { sendVerificationEmail: jest.fn() } },
      ],
    }).compile();

    service = module.get<SignupService>(SignupService);
  });

  it('throws CONFLICT when email is already registered', async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce({ id: 'existing-id' });

    await expect(service.execute({ email: 'test@example.com', password: 'Password123!', name: 'Alex' }))
      .rejects.toThrow(ConflictException);
  });
});
```

---

## 3. End-to-End (E2E) Testing (`test/*.e2e-spec.ts`)

E2E tests execute HTTP requests against a fully booted NestJS application.

> [!IMPORTANT]
> **Local Docker Postgres must already be running (`npm run docker:up`) before
> `npm run test:e2e`.** `global-setup.ts` runs `prisma migrate deploy` as the very
> first thing Jest does, with no retry — if the container isn't up (or `neuronest_test`
> doesn't exist yet, see `docs/database-and-docker.md` §4), the whole suite fails
> before a single spec runs, surfacing as `Error: connection refused` / `P1001`.

### Infrastructure & Lifecycle
- **Database Isolation**: E2E tests run against the ephemeral test database defined by `TEST_DATABASE_URL` (`postgresql://neuronest:neuronest@localhost:5432/neuronest_test?schema=public` — a database distinct from the dev `neuronest` database, auto-provisioned by `docker/initdb/01-create-test-db.sql`).
- **Pre-flight Migration (`test/helpers/global-setup.ts`)**: Jest executes `global-setup.ts` before any test suite runs, deploying all migrations via `prisma migrate deploy` against `TEST_DATABASE_URL` — overriding both `DATABASE_URL` *and* `DATABASE_DIRECT_URL` to that same value, since Prisma's CLI prefers `directUrl` for schema-changing commands whenever it's set (see `docs/database-and-docker.md` §7). Overriding only `DATABASE_URL` here previously let migrations leak to whatever `DATABASE_DIRECT_URL` pointed at in `.env` (a real Neon database) — fixed, but worth knowing if you ever touch this file again.
- **Per-Suite Truncation**: Between test suites, database tables are truncated to guarantee total test isolation.
- **App Factory (`test/helpers/test-app.ts`)**: The `createTestApp()` helper boots NestJS with the exact same middleware, pipes, exception filters, and security configurations used in production, replacing only `EmailService` with `FakeEmailService` (which records outgoing emails in memory for assertions).

### Job queue in tests

`test/helpers/setup-e2e.ts` sets `JOBS_KICK_MODE=inline` (the post-commit kick is awaited inside the request, so specs that read `ctx.mail` right after an HTTP call keep working) and `JOBS_ENABLED=false` (no cron / boot sweep). `ctx.jobs.drain()` runs due jobs until none remain; backoff is respected, so move a row's `runAt` back (`prisma.job.updateMany`) to make a retry due. `FakeEmailService.failSends = true` simulates a provider outage. Rows created through Prisma should set `runAt` explicitly when a test depends on them being due: the DB default uses the database clock, which can drift from the host's.

### AI and retention in tests

No test calls a provider: `FakeAiService` (`test/helpers/fake-ai.service.ts`) returns scripted structured output and scripted stream parts, and applies the schema and `postCheck` like the real service. Retention tests drive the purge with a controllable clock, so "no message older than the backstop exists after one pass" is asserted without waiting. Live model quality is measured separately by `npm run ai:eval*` (see [ai.md](ai.md)).

### Available E2E Suites

| Suite | File | What it Validates |
|---|---|---|
| **Auth Lifecycle** | `test/auth.e2e-spec.ts` | Complete flow: signup &rarr; email verify &rarr; login &rarr; refresh rotation &rarr; logout |
| **Account Deactivation** | `test/deactivate.e2e-spec.ts` | User self-deactivation, token revocation, immediate session termination |
| **Clinician Lifecycle** | `test/clinician-lifecycle.e2e-spec.ts` | Admin create → invitation mail → account setup → login, resend, email change, mail-provider outage, suspend/reactivate, removed application routes, non-admin 403 |
| **Job Queue** | `test/jobs.e2e-spec.ts` | Dedupe, outbox atomicity, concurrent runners process each job once, retry/backoff, DEAD, stale-lock reset, prune, release-on-shutdown, fenced completion, `run-due` token guard |
| **Admin Jobs** | `test/admin-jobs.e2e-spec.ts` | Admin list/get/requeue/run-now, 403 for non-admins, `deadJobs` in the summary |
| **Async Email** | `test/email-queue.e2e-spec.ts` | Provider outage never fails/rolls back the request, retry → DEAD → requeue, enumeration-safe 202s, late jobs are no-ops |
| **Stale Media Cleanup** | `test/media-cleanup.e2e-spec.ts` | Only stale PENDING tickets expire; hourly dedupe; confirm semantics after expiry |
| **Media Consent** | `test/consent.e2e-spec.ts` | Grant persists version/time, same version idempotent, new version supersedes, withdraw idempotent, parent-only writes, clinician/other-parent 403, concurrent grants → one open row |
| **Coaching** | `test/coaching.e2e-spec.ts` | Idempotent per-week replace, current-week resolution, out-of-range → empty, parent isolation + `authorId` redaction, clinician assignment scoping, completed plan hidden from parent |
| **Progress** | `test/progress.e2e-spec.ts` | No-plan child can log, upsert same date → one row (201/200), `planId` stamped and kept after plan completes, range/empty/future/too-old → 400, parent-only writes, history order/pagination/filters, read scoping, weekly summary maths + trend + empty week |
| **Appointments** | `test/appointment.e2e-spec.ts` | Clinician/admin publish slots, overlap/past/range/too-long/inactive-clinician rejections, free-slot listing scoped to assigned ACTIVE clinicians, booking, one-upcoming cap, **concurrent booking of one slot → one 201 + one 409 (unique `slotId`)**, unassigned slot → 404, parent-only booking, clinician/parent/admin read scoping, `?when=upcoming\|past` |
| **Expert Role** | `test/expert-role.e2e-spec.ts` | Direct expert creation and login, admin password reset ends old sessions, admin-only management routes, assignment diff, read matrix on assigned vs unassigned children, parent-contact route |
| **Conversations** | `test/conversation.e2e-spec.ts` | Human chat lifecycle, idempotent send, cursor read, authz matrix (ADMIN refused), close and idle-close, summary job via `ctx.jobs.drain()`, clock-controlled purge (rows deleted, audit fields), backstop PLACEHOLDER, no message text in `ai_runs` / `jobs` |
| **AI Chat** | `test/ai-chat.e2e-spec.ts` | Streamed happy path, retract, redirect, strike limit, caps, disconnect abort, idempotent replay, `AI_ENABLED=false`, topic list |
| **Conversation Events** | `test/conversation-events.e2e-spec.ts` | SSE on a really listening server: resume with `Last-Event-ID`, resync, heartbeat, stream caps, access lost mid-stream, guard refusals as problem+json |
| **Impersonation** | `test/impersonation.e2e-spec.ts` | Temporary admin-as-parent token (flag off = 404, blocked permissions, admin deactivation ends it) |
| **Error Shape** | `test/error-shape.e2e-spec.ts` | Verification that all errors conform to RFC 9457 `application/problem+json` |
| **RBAC Route Coverage** | `test/rbac-route-coverage.e2e-spec.ts` | Asserts every route is explicitly protected or explicitly marked `@Public()` |
| **OpenAPI Contract Drift** | `test/docs.e2e-spec.ts` | Live OpenAPI spec reflection matching expected paths and `operationId`s |

---

## 4. Automated Guardrails

NeuroNestle incorporates two specialized E2E guardrail suites that prevent security regressions and undocumented API drift:

### 1. RBAC Route Coverage Guard (`rbac-route-coverage.e2e-spec.ts`)
Iterates over every registered controller endpoint at test runtime:
- Verifies that the endpoint has an explicit security annotation: either `@Public()` or `@Auth('<permission>')` / `@RequirePermissions(...)`.
- If an engineer introduces a new controller handler and forgets to declare auth metadata, the build immediately fails.

### 2. Contract Drift Guard (`docs.e2e-spec.ts`)
Generates the OpenAPI 3.0 document in memory and checks it against an `EXPECTED` list of routes:
- Asserts that method, path, and `operationId` match exactly.
- If you add or modify a route, you must update `EXPECTED` in `test/docs.e2e-spec.ts`. This ensures documentation drift is caught at build time.

---

## 5. Running Tests

### Unit Tests
```bash
npm test                             # Run all unit tests
npm run test:watch                   # Run unit tests in interactive watch mode
npm run test:cov                     # Run unit tests and generate coverage report
npx jest src/modules/auth            # Run unit tests for a specific module
```

### E2E Tests
E2E tests require local PostgreSQL to be running:
```bash
# 1. Start local Postgres container
npm run docker:up

# 2. Run all E2E tests (runs sequentially via --runInBand)
npm run test:e2e

# 3. Run a specific E2E test file
npx jest --config ./test/jest-e2e.config.ts test/auth.e2e-spec.ts
```

---

## 6. Performance & Troubleshooting

- **`ts-jest` Overhead**: `ts-jest` performs type checking per file during test execution. If speed becomes a concern during development, run specific test files rather than the entire suite.
- **E2E Connection Refused**:
  - *Symptom*: `Error: connection refused` or `database unreachable`.
  - *Fix*: Local Docker Postgres is not running. Run `npm run docker:up` and verify with `docker compose ps`.
- **`database "neuronest_test" does not exist`**:
  - *Symptom*: `global-setup.ts`'s `prisma migrate deploy` fails immediately with `P1003`.
  - *Fix*: `docker/initdb/01-create-test-db.sql` only runs against a *fresh* volume. If you ran `docker compose down -v` and the init script didn't fire for some reason, check `docker compose logs postgres`; as a last resort, `docker exec -it neuronest-postgres psql -U neuronest -d neuronest -c "CREATE DATABASE neuronest_test;"`.
- **Database Locking / Pool Exhaustion in E2E**:
  - E2E tests run sequentially using `--runInBand` (configured in `package.json`). Do not remove `--runInBand` from `test:e2e`, as parallel suites sharing `TEST_DATABASE_URL` will cause data collisions during table truncation.
