import { envValidationSchema } from './env.validation';

describe('envValidationSchema', () => {
  const base = {
    APP_WEB_URL: 'http://localhost:3001',
    DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
    JWT_ACCESS_SECRET: 'a-sixteen-char-secret',
    EMAIL_FROM: 'NeuroNestle <no-reply@example.com>',
  };
  const production = {
    ...base,
    NODE_ENV: 'production',
    EMAIL_PROVIDER: 'resend',
    CORS_ORIGINS: 'https://app.example.com',
    CLOUDINARY_CLOUD_NAME: 'c',
    CLOUDINARY_API_KEY: 'k',
    CLOUDINARY_API_SECRET: 's',
    RESEND_API_KEY: 're_key',
  };
  const validate = (env: Record<string, string>) => envValidationSchema.validate(env);

  it('accepts a complete production environment', () => {
    expect(validate(production).error).toBeUndefined();
  });

  describe('RESEND_API_KEY (B-5)', () => {
    it('is required in production', () => {
      const env: Record<string, string> = { ...production };
      delete env.RESEND_API_KEY;
      expect(validate(env).error?.message).toContain('RESEND_API_KEY');
    });

    it('rejects an empty value in production', () => {
      expect(validate({ ...production, RESEND_API_KEY: '' }).error?.message).toContain(
        'RESEND_API_KEY',
      );
    });

    it('may be empty in development and test', () => {
      expect(
        validate({ ...base, NODE_ENV: 'development', RESEND_API_KEY: '' }).error,
      ).toBeUndefined();
      expect(validate({ ...base, NODE_ENV: 'test' }).error).toBeUndefined();
    });
  });

  describe('EMAIL_PROVIDER=brevo', () => {
    const brevo = { ...production, EMAIL_PROVIDER: 'brevo', BREVO_API_KEY: 'xkeysib-k' };

    it('requires BREVO_API_KEY (not RESEND_API_KEY) in production', () => {
      const env: Record<string, string> = { ...brevo };
      delete env.RESEND_API_KEY;
      expect(validate(env).error).toBeUndefined();
      delete env.BREVO_API_KEY;
      expect(validate(env).error?.message).toContain('BREVO_API_KEY');
    });

    it('rejects the removed smtp provider', () => {
      expect(validate({ ...production, EMAIL_PROVIDER: 'smtp' }).error?.message).toContain(
        'EMAIL_PROVIDER',
      );
    });
  });

});
