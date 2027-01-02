export type EnvReader = (key: string) => unknown;

export interface SmtpSettings {
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  password?: string;
}

export interface MailConfig {
  from: string;
  frontendUrl: string;
  /** `log` prints the message locally. `smtp` delivers through the configured provider. */
  delivery: 'log' | 'smtp';
  smtp?: SmtpSettings;
}

const DEFAULT_FROM = 'Longevita <no-reply@localhost>';
const DEFAULT_FRONTEND_URL = 'http://localhost:3000';

function readText(raw: unknown): string {
  if (raw == null) {
    return '';
  }
  return String(raw).trim();
}

function readPort(raw: unknown, fallback: number): number {
  const text = readText(raw);
  if (text === '') {
    return fallback;
  }
  const value = Number(text);
  if (!Number.isInteger(value) || value < 1 || value > 65535) {
    return fallback;
  }
  return value;
}

function readBoolean(raw: unknown, fallback: boolean): boolean {
  const text = readText(raw).toLowerCase();
  if (text === 'true') {
    return true;
  }
  if (text === 'false') {
    return false;
  }
  return fallback;
}

/**
 * SMTP settings for any provider that speaks SMTP:
 * SendGrid (smtp.sendgrid.net), Amazon SES, Resend (smtp.resend.com), or a local SMTP server.
 * Production must set MAIL_HOST. Local development without MAIL_HOST logs the email instead.
 */
export function readMailConfig(read: EnvReader): MailConfig {
  const nodeEnv = readText(read('NODE_ENV')).toLowerCase() || 'development';
  const host = readText(read('MAIL_HOST'));
  const port = readPort(read('MAIL_PORT'), 587);
  const user = readText(read('MAIL_USER'));
  const password = read('MAIL_PASSWORD') == null ? '' : String(read('MAIL_PASSWORD'));
  const from = readText(read('MAIL_FROM')) || DEFAULT_FROM;
  const frontendUrl = readText(read('FRONTEND_URL')) || DEFAULT_FRONTEND_URL;

  const smtp: SmtpSettings | undefined = host
    ? {
        host,
        port,
        secure: readBoolean(read('MAIL_SECURE'), port === 465),
        ...(user ? { user, password } : {}),
      }
    : undefined;

  return {
    from,
    frontendUrl,
    delivery: smtp || nodeEnv === 'production' ? 'smtp' : 'log',
    smtp,
  };
}

export function isDevResetTokenAllowed(nodeEnv: unknown): boolean {
  const env = readText(nodeEnv).toLowerCase() || 'development';
  return env === 'development' || env === 'test';
}
