export interface EmailMessage {
  subject: string;
  text: string;
  html: string;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function message(subject: string, lines: string[], url: string): EmailMessage {
  const text = [...lines, url].join('\n\n');
  const htmlLines = lines
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join('');
  const safeUrl = escapeHtml(url);

  return {
    subject,
    text,
    html: `${htmlLines}<p><a href="${safeUrl}">${safeUrl}</a></p>`,
  };
}

export function buildPasswordResetEmail(input: {
  fullName: string;
  resetUrl: string;
  expiresIn: string;
}): EmailMessage {
  return message(
    'Reset your Longevita password',
    [
      `Hello ${input.fullName},`,
      'We received a request to reset the password for your Longevita account.',
      `This link expires in ${input.expiresIn}. If you did not request a reset, you can ignore this email.`,
    ],
    input.resetUrl,
  );
}

export function buildWelcomeEmail(input: {
  fullName: string;
  email: string;
  verifyUrl: string;
  expiresIn: string;
}): EmailMessage {
  return message(
    'Welcome to Longevita',
    [
      `Hello ${input.fullName},`,
      `Your Longevita account for ${input.email} is ready.`,
      `Verify your email with the link below. It expires in ${input.expiresIn}.`,
    ],
    input.verifyUrl,
  );
}

export function buildVerificationEmail(input: {
  fullName: string;
  verifyUrl: string;
  expiresIn: string;
}): EmailMessage {
  return message(
    'Verify your Longevita email',
    [
      `Hello ${input.fullName},`,
      `Use the link below to verify your email address. It expires in ${input.expiresIn}.`,
      'If you did not request this, you can ignore this email.',
    ],
    input.verifyUrl,
  );
}
