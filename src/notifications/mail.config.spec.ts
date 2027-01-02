import { isDevResetTokenAllowed, readMailConfig } from './mail.config';

describe('readMailConfig', () => {
  it('logs emails in development when no SMTP host is set', () => {
    const config = readMailConfig(() => undefined);

    expect(config.delivery).toBe('log');
    expect(config.smtp).toBeUndefined();
    expect(config.frontendUrl).toBe('http://localhost:3000');
  });

  it('requires SMTP delivery in production even when the host is missing', () => {
    const config = readMailConfig((key) => (key === 'NODE_ENV' ? 'production' : undefined));

    expect(config.delivery).toBe('smtp');
    expect(config.smtp).toBeUndefined();
  });

  it('reads SMTP settings for a provider such as SendGrid, SES, or Resend', () => {
    const values: Record<string, string> = {
      NODE_ENV: 'production',
      MAIL_HOST: 'smtp.resend.com',
      MAIL_PORT: '465',
      MAIL_USER: 'resend',
      MAIL_PASSWORD: 'secret-key',
      MAIL_FROM: 'Longevita <noreply@longevita.test>',
      FRONTEND_URL: 'https://app.longevita.test',
    };

    const config = readMailConfig((key) => values[key]);

    expect(config).toMatchObject({
      delivery: 'smtp',
      from: 'Longevita <noreply@longevita.test>',
      frontendUrl: 'https://app.longevita.test',
      smtp: {
        host: 'smtp.resend.com',
        port: 465,
        secure: true,
        user: 'resend',
        password: 'secret-key',
      },
    });
  });

  it('keeps an invalid port on the default', () => {
    const config = readMailConfig((key) => (key === 'MAIL_HOST' ? 'localhost' : key === 'MAIL_PORT' ? '0' : undefined));

    expect(config.smtp?.port).toBe(587);
    expect(config.smtp?.secure).toBe(false);
  });
});

describe('isDevResetTokenAllowed', () => {
  it('allows the dev reset token only in development and test', () => {
    expect(isDevResetTokenAllowed(undefined)).toBe(true);
    expect(isDevResetTokenAllowed('development')).toBe(true);
    expect(isDevResetTokenAllowed('test')).toBe(true);
    expect(isDevResetTokenAllowed('production')).toBe(false);
    expect(isDevResetTokenAllowed('staging')).toBe(false);
  });
});
