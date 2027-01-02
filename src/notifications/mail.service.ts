import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer = require('nodemailer');
import {
  buildPasswordResetEmail,
  buildVerificationEmail,
  buildWelcomeEmail,
} from './email-templates';
import { MailConfig, readMailConfig } from './mail.config';

export interface OutboundEmail {
  to: string;
  fullName: string;
  token: string;
  expiresIn: string;
}

/**
 * Sends account emails through SMTP.
 * Point MAIL_HOST at SendGrid, Amazon SES, Resend, or any other SMTP server.
 * Without MAIL_HOST, development and test log the message instead of sending it.
 */
@Injectable()
export class MailService implements OnModuleInit {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    const settings = this.settings();
    if (settings.delivery === 'smtp' && !settings.smtp) {
      throw new Error(
        'MAIL_HOST is required when NODE_ENV=production. Set SMTP credentials before starting the API.',
      );
    }
  }

  sendPasswordResetEmail(input: OutboundEmail): Promise<void> {
    const settings = this.settings();
    return this.deliver(
      input.to,
      buildPasswordResetEmail({
        fullName: input.fullName,
        resetUrl: this.actionUrl(settings.frontendUrl, 'reset-password', input.token),
        expiresIn: input.expiresIn,
      }),
      settings,
    );
  }

  sendWelcomeEmail(input: OutboundEmail & { email: string }): Promise<void> {
    const settings = this.settings();
    return this.deliver(
      input.to,
      buildWelcomeEmail({
        fullName: input.fullName,
        email: input.email,
        verifyUrl: this.actionUrl(settings.frontendUrl, 'verify-email', input.token),
        expiresIn: input.expiresIn,
      }),
      settings,
    );
  }

  sendVerificationEmail(input: OutboundEmail): Promise<void> {
    const settings = this.settings();
    return this.deliver(
      input.to,
      buildVerificationEmail({
        fullName: input.fullName,
        verifyUrl: this.actionUrl(settings.frontendUrl, 'verify-email', input.token),
        expiresIn: input.expiresIn,
      }),
      settings,
    );
  }

  private settings(): MailConfig {
    return readMailConfig((key) => this.config.get(key));
  }

  private actionUrl(frontendUrl: string, path: string, token: string): string {
    const base = frontendUrl.endsWith('/') ? frontendUrl : `${frontendUrl}/`;
    const url = new URL(path, base);
    url.searchParams.set('token', token);
    return url.toString();
  }

  private async deliver(
    to: string,
    message: { subject: string; text: string; html: string },
    settings: MailConfig,
  ): Promise<void> {
    if (!settings.smtp) {
      if (settings.delivery === 'log') {
        this.logger.log(`Email for ${to}\nSubject: ${message.subject}\n${message.text}`);
        return;
      }
      throw new Error('MAIL_HOST is not configured.');
    }

    const transporter = nodemailer.createTransport({
      host: settings.smtp.host,
      port: settings.smtp.port,
      secure: settings.smtp.secure,
      auth: settings.smtp.user
        ? { user: settings.smtp.user, pass: settings.smtp.password ?? '' }
        : undefined,
    });

    await transporter.sendMail({
      from: settings.from,
      to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
  }
}
