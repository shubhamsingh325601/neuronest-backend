# NeuroNestle — Backend API

NeuroNestle is a unified, role-based therapy-support platform for children with autism and ADHD — no AI/ML. Schools (SENCo/admins, teachers/TAs, cover staff), parents/carers, children, and a NeuroNestle Practice Lead share one app with consent-based information sharing between roles; system administrators oversee platform governance.

This repository hosts the **NeuroNestle Backend API**, built as a modular monolith in NestJS and PostgreSQL.

---

## 1. System Overview & Core Capabilities

The backend currently delivers the following production-grade capabilities:
- **Authentication & Account Security**: Email/password signup with argon2id, email verification, login with opaque rotating refresh tokens and automatic family reuse revocation, and password reset.
- **User Profile Management**: Authenticated user profiles (`GET /v1/users/me`) and self-deactivation with immediate session invalidation.
- **Clinician Onboarding**: Admin-created clinicians with an emailed account-setup invitation (create, list, update, resend), plus activate/deactivate via user status.
- **Authorization Engine**: Static Role-Based Access Control (RBAC) with compile-time type safety and automated route security guardrails.

> [!TIP]
> For delivery plans, active milestones, and future phase roadmaps, see [`docs/plans/README.md`](docs/plans/README.md).

---

## 2. Tech Stack

| Layer / Concern | Technology | Technical Rationale |
|---|---|---|
| **Runtime** | Node 22 (LTS), TypeScript 5.7 | Modern ECMAScript features, native performance, strict type checking |
| **Framework** | NestJS 11 | Modular monolith architecture, dependency injection, declarative validation |
| **Database & ORM** | PostgreSQL 16 via Prisma 6 | Relational consistency (3NF), UUIDv4 keys, JSONB flexibility, type-safe queries |
| **Authentication** | In-house JWT + Opaque Refresh Tokens | Argon2id password hashing, SHA-256 token hashing at rest, automatic token family revocation |
| **Validation** | `class-validator` & `class-transformer` | Global `ValidationPipe` with payload whitelisting and type coercion |
| **Error Handling** | RFC 9457 Problem Details | Standardized `application/problem+json` error envelopes with stable error codes |
| **Observability** | `nestjs-pino` & `@sentry/nestjs` | High-performance structured logging, request ID correlation, automated 5xx alerting |
| **Rate Limiting** | `@nestjs/throttler` | Identity-keyed (user / email / token, no client IP); sensitive auth routes constrained to 5 req/60s |
| **API Documentation** | Scalar Reference (`@scalar/nestjs-api-reference`) | Interactive OpenAPI 3.0 docs rendered live at `/docs`, raw spec at `/openapi.json` |

---

## 3. Prerequisites

- **Node.js**: v22.x or higher
- **npm**: v10.x or higher
- **PostgreSQL 16**: Cloud instance (e.g. [Neon](https://neon.tech)) or local PostgreSQL via Docker
- **Docker Desktop**: Required to run the local containerized PostgreSQL instance for E2E tests

---

## 4. Quickstart

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Configure Environment Variables
Copy the example environment file:
```bash
cp .env.example .env
```
Edit `.env` with your settings:
- `DATABASE_URL`: Connection string for your development PostgreSQL database (Neon branch or local Docker).
- `JWT_ACCESS_SECRET`: Any secure random secret (&ge; 16 characters).
- `EMAIL_PROVIDER`, `EMAIL_FROM` and the provider's credentials: see [Email setup](#email-setup). In development/test, with no credentials, outgoing emails are logged to stdout.
- *(Optional)*: `SENTRY_DSN` (if unset, error tracking is a no-op).

### Step 3: Start Local Database (if using Docker)
```bash
npm run docker:up
```

### Step 4: Run Migrations & Seed
```bash
npm run prisma:deploy               # Apply existing database migrations
npm run prisma:generate             # Generate typed Prisma client
npm run db:seed                     # Seed initial ADMIN account (from ADMIN_EMAIL/ADMIN_PASSWORD)
```

### Step 5: Start Development Server
```bash
npm run dev
```
- API server runs at: `http://localhost:3000`
- Interactive API Documentation (Scalar): `http://localhost:3000/docs`
- Health check: `http://localhost:3000/health` &rarr; `{"status":"ok","db":"up"}`

### Email setup

Email goes through the provider-agnostic `EmailService`; `EMAIL_PROVIDER` picks the implementation (`resend` default, or `brevo`). In production the app **refuses to boot** if the selected provider's credentials are missing.

| Stage | Provider | `EMAIL_FROM` | Who can receive |
|---|---|---|---|
| **1 — no domain** | `resend` | `NeuroNestle <onboarding@resend.dev>` | Only the Resend account owner's address (403 `validation_error` otherwise) |
| **1 — no domain** | `brevo` | `NeuroNestle <you@gmail.com>` (a sender verified in Brevo) | Anyone; 300 messages/day on the free plan |
| **2 — verified domain** | `resend` (or `brevo`) | `NeuroNestle <no-reply@mail.yourdomain.com>` | Anyone |

- **Resend rules** (from the [Resend error reference](https://resend.com/docs/api-reference/errors)): an unverified `from` domain returns 403 `validation_error` ("domain is not verified"); without a verified domain you can only send test emails to your own address. Stage 2: add the domain in Resend, publish its SPF/DKIM DNS records, wait for "Verified", then change `EMAIL_FROM`.
- **Brevo**: create an API key (SMTP & API → API Keys), add and verify a sender address (Senders & IP → Senders; Brevo emails a confirmation link), then set `EMAIL_PROVIDER=brevo`, `BREVO_API_KEY` and `EMAIL_FROM` to that exact address. A `from` that is not a verified sender is rejected with 400. Mail from a free-mail sender (gmail.com) may land in spam; verify a domain for production.
- **Render**: free web services block outbound SMTP ports 25/465/587 ([changelog](https://render.com/changelog/free-web-services-will-no-longer-allow-outbound-traffic-to-smtp-ports)), which is why the app only uses HTTPS providers (Resend, Brevo).
- **Failures are not silent**: the auth emails are queue jobs. A provider error is logged with its reason (status/code, masked recipient — never credentials), the job retries with backoff, and after `JOBS_MAX_ATTEMPTS` it goes `DEAD` and is reported to Sentry. The signup/forgot-password request itself still returns `202` (no account enumeration), so watch the logs or `jobs` table for `DEAD` rows.

---

## 5. Database Architecture & Workflows

NeuroNestle operates a dual-database model ensuring development and automated testing never interfere:

- **Development Database (`DATABASE_URL`)**: Persistent database for local development, migrations, and manual testing.
- **Test Database (`TEST_DATABASE_URL`)**: Isolated local Docker Postgres database truncated between automated E2E suites.

```bash
# Database Management Scripts
npm run prisma:migrate              # Author a new migration (prisma migrate dev)
npm run prisma:deploy               # Apply migrations in CI/production (prisma migrate deploy)
npm run prisma:generate             # Regenerate TypeScript Prisma Client
npm run prisma:studio               # Launch Prisma Studio web GUI
npm run db:seed                     # Run idempotent database seed
```

> For comprehensive schema conventions, 3NF normalization, JSONB usage, and Docker Compose details, see [`docs/database-and-docker.md`](docs/database-and-docker.md).

---

## 6. Testing Strategy

We follow a two-tier testing methodology:
- **Unit Tests (`npm test`)**: Co-located with each service (`*.service.spec.ts`). Mock `PrismaService` and `EmailService`. Run entirely in memory with zero database or network overhead.
- **End-to-End Tests (`npm run test:e2e`)**: Spin up the real NestJS application against the local Docker PostgreSQL database (`TEST_DATABASE_URL`). Validate complete HTTP request/response lifecycles, authentication guards, transactions, and automated contract guardrails (`docs.e2e-spec.ts` and `rbac-route-coverage.e2e-spec.ts`).

```bash
npm test                            # Run all unit tests
npm run test:watch                  # Run unit tests in watch mode
npm run test:cov                    # Run unit tests with coverage report
npm run docker:up && npm run test:e2e # Run end-to-end tests
```

> For testing philosophy, mock examples, and troubleshooting, see [`docs/testing.md`](docs/testing.md).

---

## 7. Available Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Launch development server with file watch and auto-reload |
| `npm run build` | Compile production TypeScript build into `dist/` |
| `npm run start:prod` | Execute production build (`node dist/main.js`) |
| `npm test` | Run Jest unit tests (isolated, no DB) |
| `npm run test:e2e` | Run Jest E2E tests (real Nest app, local Docker DB) |
| `npm run lint` | Analyze and autofix TypeScript formatting & lint rules (ESLint v9) |
| `npm run format` | Format files with Prettier |
| `npm run docker:up` / `docker:down` | Manage local Docker Postgres container lifecycle |
| `npm run prisma:migrate` | Author and apply new migrations during local development |
| `npm run prisma:deploy` | Apply committed migrations (for CI, staging, and production) |
| `npm run prisma:generate` | Update Prisma Client types from `schema.prisma` |
| `npm run db:seed` | Run idempotent administrator bootstrapping seed |

---

## 8. Documentation Index

Detailed architectural documentation is organized in [`docs/`](docs/README.md):

- [Architecture & Scalability](docs/architecture.md) — Modular monolith topology, request pipeline, and 2–3 year growth seams.
- [API Conventions & Errors](docs/api-conventions.md) — HTTP standards, cursor pagination, and RFC 9457 Problem Details.
- [Database & Docker](docs/database-and-docker.md) — Schema normalization, JSONB, Docker Compose, and migration workflows.
- [Testing Guide](docs/testing.md) — Unit and E2E testing architecture, mock patterns, and contract drift guards.
- [Authentication Flows](docs/auth-flows.md) — Complete token rotation, argon2id hashing, and session revocation sequences.
- [RBAC & Permissions](docs/rbac.md) — Static role-to-permission mapping and route authorization.
- [Agent Guidelines](AGENTS.md) — Rules of engagement, coding standards, and AI agent context-loading matrix.
- [Agent Skills](.claude/skills/) — Actionable workflows for adding feature slices, permissions, and database migrations.

---

## 9. License

Proprietary — All rights reserved.
