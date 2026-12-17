import request from 'supertest';
import { createTestApp, type TestContext } from './helpers/test-app';

/**
 * Doc-drift guard. Every endpoint this phase ships must appear in the generated
 * OpenAPI document with the expected path + operationId. Rename or drop a route
 * without updating this list and the build fails here.
 */
const EXPECTED: Array<{ method: string; path: string; operationId: string }> = [
  { method: 'post', path: '/v1/auth/signup', operationId: 'authSignup' },
  { method: 'post', path: '/v1/auth/verify-email', operationId: 'authVerifyEmail' },
  { method: 'post', path: '/v1/auth/resend-verification', operationId: 'authResendVerification' },
  { method: 'post', path: '/v1/auth/login', operationId: 'authLogin' },
  { method: 'post', path: '/v1/auth/refresh', operationId: 'authRefresh' },
  { method: 'post', path: '/v1/auth/logout', operationId: 'authLogout' },
  { method: 'post', path: '/v1/auth/forgot-password', operationId: 'authForgotPassword' },
  { method: 'post', path: '/v1/auth/reset-password', operationId: 'authResetPassword' },
  {
    method: 'post',
    path: '/v1/auth/complete-account-setup',
    operationId: 'authCompleteAccountSetup',
  },
  { method: 'get', path: '/v1/users/me', operationId: 'usersGetMe' },
  { method: 'patch', path: '/v1/users/me', operationId: 'usersUpdateMe' },
  { method: 'patch', path: '/v1/children/{id}', operationId: 'childUpdate' },
  { method: 'post', path: '/v1/users/me/deactivate', operationId: 'usersDeactivateMe' },
  { method: 'get', path: '/v1/users', operationId: 'userList' },
  { method: 'get', path: '/v1/users/{id}', operationId: 'userGet' },
  { method: 'post', path: '/v1/users/{id}/impersonate', operationId: 'userImpersonate' },
  { method: 'get', path: '/v1/children/{childId}/consent', operationId: 'consentGet' },
  { method: 'post', path: '/v1/children/{childId}/consent', operationId: 'consentGrant' },
  {
    method: 'post',
    path: '/v1/children/{childId}/consent/withdraw',
    operationId: 'consentWithdraw',
  },
  { method: 'get', path: '/v1/users/me/preferences', operationId: 'usersGetPreferences' },
  { method: 'patch', path: '/v1/users/me/preferences', operationId: 'usersUpdatePreferences' },
  { method: 'post', path: '/v1/devices', operationId: 'devicesRegister' },
  { method: 'post', path: '/v1/devices/unregister', operationId: 'devicesUnregister' },
  { method: 'get', path: '/v1/health', operationId: 'healthCheck' },
  { method: 'post', path: '/v1/children', operationId: 'childCreate' },
  { method: 'get', path: '/v1/children', operationId: 'childList' },
  { method: 'get', path: '/v1/children/{id}', operationId: 'childGet' },
  {
    method: 'post',
    path: '/v1/users/{id}/suspend',
    operationId: 'userSuspend',
  },
  {
    method: 'post',
    path: '/v1/users/{id}/reactivate',
    operationId: 'userReactivate',
  },
  {
    method: 'post',
    path: '/v1/auth/change-password',
    operationId: 'authChangePassword',
  },
  {
    method: 'get',
    path: '/v1/admin/summary',
    operationId: 'adminSummaryGet',
  },
  { method: 'post', path: '/v1/jobs/run-due', operationId: 'jobRunDue' },
  { method: 'get', path: '/v1/admin/jobs', operationId: 'jobList' },
  { method: 'get', path: '/v1/admin/jobs/{id}', operationId: 'jobGet' },
  { method: 'post', path: '/v1/admin/jobs/{id}/requeue', operationId: 'jobRequeue' },
  { method: 'post', path: '/v1/admin/jobs/run-due', operationId: 'jobRunDueAdmin' },
  { method: 'post', path: '/v1/schools', operationId: 'schoolCreate' },
  { method: 'get', path: '/v1/schools', operationId: 'schoolList' },
  { method: 'post', path: '/v1/schools/{id}/members', operationId: 'schoolMemberAdd' },
  { method: 'post', path: '/v1/schools/{id}/members/invite', operationId: 'schoolMemberInvite' },
  { method: 'get', path: '/v1/schools/{id}/members', operationId: 'schoolMemberList' },
  { method: 'get', path: '/v1/users/me/schools', operationId: 'usersGetMySchools' },
  { method: 'post', path: '/v1/schools/{id}/children', operationId: 'schoolChildCreate' },
  { method: 'get', path: '/v1/schools/{id}/children', operationId: 'schoolChildrenList' },
  { method: 'get', path: '/v1/children/my-class', operationId: 'childrenMyClassList' },
  { method: 'post', path: '/v1/children/{id}/teachers', operationId: 'childAssignTeacher' },
  { method: 'get', path: '/v1/children/{childId}/consent-matrix', operationId: 'consentMatrixGet' },
  { method: 'post', path: '/v1/children/{childId}/consent-matrix', operationId: 'consentMatrixGrant' },
  {
    method: 'post',
    path: '/v1/children/{childId}/consent-matrix/withdraw',
    operationId: 'consentMatrixWithdraw',
  },
  { method: 'post', path: '/v1/children/{childId}/quick-logs', operationId: 'quickLogCreate' },
  { method: 'get', path: '/v1/children/{childId}/quick-logs', operationId: 'quickLogList' },
  { method: 'get', path: '/v1/strategies', operationId: 'strategyList' },
  { method: 'get', path: '/v1/strategies/situations', operationId: 'strategySituationList' },
  { method: 'post', path: '/v1/goals', operationId: 'goalCreateOwn' },
  { method: 'get', path: '/v1/goals', operationId: 'goalListOwn' },
  { method: 'patch', path: '/v1/goals/{id}', operationId: 'goalUpdateOwn' },
  { method: 'post', path: '/v1/goals/{id}/observations', operationId: 'goalLinkObservationOwn' },
  { method: 'post', path: '/v1/children/{childId}/goals', operationId: 'goalCreateClass' },
  { method: 'get', path: '/v1/children/{childId}/goals', operationId: 'goalListClass' },
  { method: 'patch', path: '/v1/children/{childId}/goals/{id}', operationId: 'goalUpdateClass' },
  {
    method: 'post',
    path: '/v1/children/{childId}/goals/{id}/observations',
    operationId: 'goalLinkObservationClass',
  },
  { method: 'get', path: '/v1/children/{childId}/reviews', operationId: 'reviewList' },
  {
    method: 'post',
    path: '/v1/children/{childId}/reviews/{id}/complete',
    operationId: 'reviewComplete',
  },
  { method: 'get', path: '/v1/children/{childId}/passport', operationId: 'childPassportGet' },
  { method: 'get', path: '/v1/children/{childId}/evidence-pack', operationId: 'evidencePackGenerate' },
  { method: 'post', path: '/v1/adhd-feedback', operationId: 'adhdFeedbackCreateOwn' },
  { method: 'get', path: '/v1/adhd-feedback', operationId: 'adhdFeedbackListOwn' },
  { method: 'post', path: '/v1/children/{childId}/adhd-feedback', operationId: 'adhdFeedbackCreateClass' },
  { method: 'get', path: '/v1/children/{childId}/adhd-feedback', operationId: 'adhdFeedbackListClass' },
  { method: 'get', path: '/v1/compass', operationId: 'compassGetOwn' },
  { method: 'get', path: '/v1/children/{childId}/compass', operationId: 'compassGetClass' },
  { method: 'get', path: '/v1/schools/{id}/reports/bias', operationId: 'reportBiasGet' },
  { method: 'get', path: '/v1/reports/load', operationId: 'reportLoadGetOwn' },
  { method: 'get', path: '/v1/schools/{id}/reports/load', operationId: 'reportLoadGetSchool' },
  { method: 'get', path: '/v1/schools/{id}/reports/time-to-support', operationId: 'reportTtsGet' },
  { method: 'get', path: '/v1/reports/four-circle', operationId: 'reportFourCircleGetOwn' },
  { method: 'get', path: '/v1/children/{childId}/reports/four-circle', operationId: 'reportFourCircleGetClass' },
];

describe('OpenAPI spec (e2e)', () => {
  let ctx: TestContext;
  let spec: {
    paths: Record<string, Record<string, { operationId?: string }>>;
  };

  beforeAll(async () => {
    ctx = await createTestApp();
    const res = await request(ctx.app.getHttpServer()).get('/openapi.json');
    expect(res.status).toBe(200);
    spec = res.body;
  });
  afterAll(async () => {
    await ctx.close();
  });

  it.each(EXPECTED)('documents $method $path as $operationId', ({ method, path, operationId }) => {
    const operation = spec.paths?.[path]?.[method];
    expect(operation).toBeDefined();
    expect(operation.operationId).toBe(operationId);
  });

  it('exposes exactly the endpoints in this phase', () => {
    const documented = Object.entries(spec.paths).flatMap(([path, methods]) =>
      Object.keys(methods).map((method) => `${method} ${path}`),
    );
    expect(documented.sort()).toEqual(EXPECTED.map((e) => `${e.method} ${e.path}`).sort());
  });
});
