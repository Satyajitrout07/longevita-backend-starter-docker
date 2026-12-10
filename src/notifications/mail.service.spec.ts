import { ConfigService } from '@nestjs/config';
import { MailService } from './mail.service';

jest.mock('nodemailer', () => ({
  createTransport: jest.fn(),
}));

import nodemailer = require('nodemailer');

function buildService(values: Record<string, string | undefined>) {
  const config = {
    get: (key: string) => values[key],
  } as unknown as ConfigService;
  return new MailService(config);
}

describe('MailService', () => {
  const sendMail = jest.fn().mockResolvedValue({});

  beforeEach(() => {
    sendMail.mockClear();
    (nodemailer.createTransport as jest.Mock).mockReset();
    (nodemailer.createTransport as jest.Mock).mockReturnValue({ sendMail });
  });

  it('refuses to start in production without an SMTP host', () => {
    const mail = buildService({ NODE_ENV: 'production' });

    expect(() => mail.onModuleInit()).toThrow(/MAIL_HOST is required/);
  });

  it('logs the email in development when SMTP is not configured', async () => {
    const mail = buildService({});
    const log = jest.spyOn(
      (mail as unknown as { logger: { log: (message: string) => void } }).logger,
      'log',
    ).mockImplementation(() => undefined);

    await mail.sendPasswordResetEmail({
      to: 'priya@example.com',
      fullName: 'Priya Sharma',
      token: 'reset-token',
      expiresIn: '30 minutes',
    });

    expect(nodemailer.createTransport).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledWith(expect.stringContaining('reset-password?token=reset-token'));
  });

  it('sends through the configured SMTP provider', async () => {
    const mail = buildService({
      NODE_ENV: 'production',
      MAIL_HOST: 'smtp.resend.com',
      MAIL_PORT: '587',
      MAIL_USER: 'resend',
      MAIL_PASSWORD: 'api-key',
      MAIL_FROM: 'Longevita <noreply@longevita.test>',
      FRONTEND_URL: 'https://app.longevita.test',
    });

    await mail.sendVerificationEmail({
      to: 'priya@example.com',
      fullName: 'Priya Sharma',
      token: 'verify-token',
      expiresIn: '24 hours',
    });

    expect(nodemailer.createTransport).toHaveBeenCalledWith({
      host: 'smtp.resend.com',
      port: 587,
      secure: false,
      auth: { user: 'resend', pass: 'api-key' },
    });
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        from: 'Longevita <noreply@longevita.test>',
        to: 'priya@example.com',
        subject: 'Verify your Longevita email',
      }),
    );
    const body = String(sendMail.mock.calls[0][0].text);
    expect(body).toContain('https://app.longevita.test/verify-email?token=verify-token');
  });
});
