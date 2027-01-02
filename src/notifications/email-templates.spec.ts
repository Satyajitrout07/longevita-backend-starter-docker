import {
  buildPasswordResetEmail,
  buildVerificationEmail,
  buildWelcomeEmail,
} from './email-templates';

describe('email templates', () => {
  const person = 'Priya <script>';

  it('builds a password reset email without treating the name as HTML', () => {
    const message = buildPasswordResetEmail({
      fullName: person,
      resetUrl: 'https://app.longevita.test/reset-password?token=abc',
      expiresIn: '30 minutes',
    });

    expect(message.subject).toBe('Reset your Longevita password');
    expect(message.text).toContain('Hello Priya <script>,');
    expect(message.text).toContain('30 minutes');
    expect(message.text).toContain('https://app.longevita.test/reset-password?token=abc');
    expect(message.html).toContain('Priya &lt;script&gt;');
    expect(message.html).not.toContain('<script>');
  });

  it('includes the account email and verification link in the welcome email', () => {
    const message = buildWelcomeEmail({
      fullName: 'Priya Sharma',
      email: 'priya@example.com',
      verifyUrl: 'https://app.longevita.test/verify-email?token=abc',
      expiresIn: '24 hours',
    });

    expect(message.subject).toBe('Welcome to Longevita');
    expect(message.text).toContain('priya@example.com');
    expect(message.text).toContain('https://app.longevita.test/verify-email?token=abc');
  });

  it('builds a verification email with an expiry', () => {
    const message = buildVerificationEmail({
      fullName: 'Priya Sharma',
      verifyUrl: 'https://app.longevita.test/verify-email?token=abc',
      expiresIn: '24 hours',
    });

    expect(message.subject).toBe('Verify your Longevita email');
    expect(message.text).toContain('24 hours');
  });
});
