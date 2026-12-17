import request from 'supertest';
import { Role, UserStatus } from '@prisma/client';
import { PasswordService } from '@common/crypto/password.service';
import { createTestApp, type TestContext } from './helpers/test-app';

describe('Parent notification preferences (e2e)', () => {
  let ctx: TestContext;
  const http = () => request(ctx.app.getHttpServer());
  const password = 'a-strong-passphrase';
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  const createLoggedInUser = async (email: string, role: Role) => {
    const passwords = ctx.app.get(PasswordService);
    const user = await ctx.prisma.user.create({
      data: {
        email,
        passwordHash: await passwords.hash(password),
        name: `${role} ${email.split('@')[0]}`,
        role,
        status: UserStatus.ACTIVE,
        emailVerifiedAt: new Date(),
      },
    });
    const login = await http().post('/v1/auth/login').send({ email, password });
    return { id: user.id, token: login.body.accessToken as string };
  };

  let parent: { id: string; token: string };
  let otherParent: { id: string; token: string };

  beforeAll(async () => {
    ctx = await createTestApp();
    parent = await createLoggedInUser('pcp-parent@example.com', Role.PARENT);
    otherParent = await createLoggedInUser('pcp-other@example.com', Role.PARENT);
  });
  afterAll(async () => {
    await ctx.close();
  });

  describe('GET/PATCH /users/me/preferences', () => {
    it('returns the defaults, then keeps what the user changes', async () => {
      const first = await http().get('/v1/users/me/preferences').set(auth(parent.token));
      expect(first.status).toBe(200);
      expect(first.body).toEqual({
        coachingInApp: true,
        coachingEmail: false,
        coachingWhatsapp: false,
        appointmentReminders: true,
        consultationArchive: true,
      });

      const patch = await http()
        .patch('/v1/users/me/preferences')
        .set(auth(parent.token))
        .send({ coachingEmail: true, consultationArchive: false });
      expect(patch.status).toBe(200);

      const again = await http().get('/v1/users/me/preferences').set(auth(parent.token));
      expect(again.body).toMatchObject({ coachingEmail: true, consultationArchive: false, coachingInApp: true });
    });

    it('is per user, rejects unknown settings and needs a token', async () => {
      const other = await http().get('/v1/users/me/preferences').set(auth(otherParent.token));
      expect(other.body.coachingEmail).toBe(false);
      expect(
        (await http().patch('/v1/users/me/preferences').set(auth(parent.token)).send({ unknownSetting: true }))
          .status,
      ).toBe(400);
      expect((await http().get('/v1/users/me/preferences')).status).toBe(401);
    });
  });
});