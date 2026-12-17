import request from 'supertest';
import { Role, UserStatus } from '@prisma/client';
import { PasswordService } from '@common/crypto/password.service';
import { createTestApp, type TestContext } from './helpers/test-app';

/**
 * `/v1/auth/*` is throttled to 5 req/60s per identity (email / token / user id, never IP —
 * see docs/api-conventions.md), and every actor below only needs one `/v1/auth/login`
 * call (users are seeded directly via Prisma, bypassing signup/verify entirely — same
 * technique as the admin seed in user-status.e2e-spec.ts). All four actors
 * are created once in `beforeAll` and reused across every `it`, to stay well under
 * that budget in a single test run.
 */
describe('Core Care Domain: Child ownership and read isolation (e2e)', () => {
  let ctx: TestContext;
  const http = () => request(ctx.app.getHttpServer());
  const password = 'a-strong-passphrase';

  const createLoggedInUser = async (email: string, role: Role) => {
    const passwords = ctx.app.get(PasswordService);
    const user = await ctx.prisma.user.create({
      data: {
        email,
        passwordHash: await passwords.hash(password),
        name: role,
        role,
        status: UserStatus.ACTIVE,
        emailVerifiedAt: new Date(),
      },
    });
    const login = await http().post('/v1/auth/login').send({ email, password });
    return { id: user.id, token: login.body.accessToken as string };
  };
  const asToken = (token: string) => (req: request.Test) =>
    req.set('Authorization', `Bearer ${token}`);

  let parentOwner: { id: string; token: string };
  let parentOther: { id: string; token: string };
  let admin: { id: string; token: string };
  let clinicianOther: { id: string; token: string };
  let childId: string;

  beforeAll(async () => {
    ctx = await createTestApp();
    [parentOwner, parentOther, admin, clinicianOther] = await Promise.all([
      createLoggedInUser('owner@example.com', Role.PARENT),
      createLoggedInUser('other-parent@example.com', Role.PARENT),
      createLoggedInUser('admin@example.com', Role.ADMIN),
      createLoggedInUser('other-clinician@example.com', Role.CLINICIAN),
    ]);
  });
  afterAll(async () => {
    await ctx.close();
  });

  it('a parent creates their own child', async () => {
    const res = await asToken(parentOwner.token)(
      http().post('/v1/children').send({ name: 'Alex', dateOfBirth: '2019-05-14' }),
    );
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ name: 'Alex', parentId: parentOwner.id });
    childId = res.body.id as string;
  });

  describe('B-9: dateOfBirth validation', () => {
    const create = (dateOfBirth: string) =>
      asToken(parentOther.token)(http().post('/v1/children').send({ name: 'Sam', dateOfBirth }));
    const day = (offset: number) =>
      new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

    it.each([
      ['a future date', () => day(2)],
      ['a datetime', () => '2019-05-14T00:00:00.000Z'],
      ['a non-existent calendar date', () => '2019-02-30'],
    ])('rejects %s with 400 VALIDATION_ERROR', async (_label, value) => {
      const res = await create(value());
      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    });

    it('accepts today (and a past date, already covered above)', async () => {
      const res = await create(day(0));
      expect(res.status).toBe(201);
      // Remove it so this parent has no child for the isolation tests below.
      await ctx.prisma.child.delete({ where: { id: res.body.id as string } });
    });
  });

  it('a second create by the same parent is a 409', async () => {
    const res = await asToken(parentOwner.token)(
      http().post('/v1/children').send({ name: 'Sam', dateOfBirth: '2020-01-01' }),
    );
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('CHILD_ALREADY_EXISTS');
  });

  it('the owning parent can read their child', async () => {
    const res = await asToken(parentOwner.token)(http().get(`/v1/children/${childId}`));
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(childId);
  });

  it('a different parent cannot read it', async () => {
    const res = await asToken(parentOther.token)(http().get(`/v1/children/${childId}`));
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });

  it('a clinician cannot read another parent’s child', async () => {
    const res = await asToken(clinicianOther.token)(http().get(`/v1/children/${childId}`));
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });

  it('admin reads it unconditionally', async () => {
    const res = await asToken(admin.token)(http().get(`/v1/children/${childId}`));
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(childId);
  });

  it('a non-existent child id is a 404', async () => {
    const res = await asToken(admin.token)(
      http().get('/v1/children/11111111-1111-1111-1111-111111111111'),
    );
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('CHILD_NOT_FOUND');
  });
});
