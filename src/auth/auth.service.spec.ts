import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserRole, UserStatus } from '@prisma/client';
import { MailService } from '../notifications/mail.service';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

const member = {
  id: 'user-1',
  fullName: 'Priya Sharma',
  email: 'priya@example.com',
  mobile: null,
  dateOfBirth: null,
  gender: null,
  heightCm: null,
  profileImage: null,
  role: UserRole.MEMBER,
  status: UserStatus.ACTIVE,
  emailVerifiedAt: null as Date | null,
  passwordHash: 'hashed-password',
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
  updatedAt: new Date('2026-12-01T00:00:00.000Z'),
};

function buildPrisma() {
  const prisma = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    plan: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
    },
    userSubscription: { create: jest.fn() },
    userActionItem: { create: jest.fn() },
    passwordResetToken: {
      updateMany: jest.fn(),
      create: jest.fn(),
    },
    emailVerificationToken: {
      updateMany: jest.fn(),
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    refreshToken: { create: jest.fn(), updateMany: jest.fn() },
    $transaction: jest.fn(),
  };

  prisma.$transaction.mockImplementation(async (input: unknown) => {
    if (typeof input === 'function') {
      return (input as (tx: typeof prisma) => unknown)(prisma);
    }
    return Promise.all(input as Promise<unknown>[]);
  });

  return prisma;
}

function buildAuth(nodeEnv: string | undefined) {
  const prisma = buildPrisma();
  const jwt = {
    signAsync: jest.fn().mockResolvedValue('access-token'),
  } as unknown as JwtService;
  const config = {
    get: (key: string) => (key === 'NODE_ENV' ? nodeEnv : undefined),
    getOrThrow: () => 'test-secret',
  } as unknown as ConfigService;
  const mail = {
    sendWelcomeEmail: jest.fn().mockResolvedValue(undefined),
    sendPasswordResetEmail: jest.fn().mockResolvedValue(undefined),
    sendVerificationEmail: jest.fn().mockResolvedValue(undefined),
  };

  const auth = new AuthService(
    prisma as unknown as PrismaService,
    jwt,
    config,
    mail as unknown as MailService,
  );

  return { auth, prisma, mail };
}

describe('AuthService email flows', () => {
  it('sends a welcome email on registration and does not return the verification token', async () => {
    const { auth, prisma, mail } = buildAuth('production');
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue({ ...member, passwordHash: undefined });
    prisma.plan.findUnique.mockResolvedValue({
      id: 'plan-1',
      name: 'Standard',
      code: 'standard',
    });

    const result = await auth.register({
      fullName: 'Priya Sharma',
      email: 'Priya@Example.com',
      password: 'Use-a-strong-password-123',
    });

    expect(mail.sendWelcomeEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'priya@example.com',
        email: 'priya@example.com',
        fullName: 'Priya Sharma',
        expiresIn: '24 hours',
      }),
    );
    const token = mail.sendWelcomeEmail.mock.calls[0][0].token as string;
    expect(token).toEqual(expect.any(String));
    expect(JSON.stringify(result)).not.toContain(token);
    expect(result.data.user.email).toBe('priya@example.com');
    expect(prisma.emailVerificationToken.create).toHaveBeenCalled();
  });

  it('emails reset instructions in production and hides the reset token', async () => {
    const { auth, prisma, mail } = buildAuth('production');
    prisma.user.findUnique.mockResolvedValue(member);

    const result = await auth.forgotPassword({ email: 'priya@example.com' });

    expect(mail.sendPasswordResetEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'priya@example.com',
        fullName: 'Priya Sharma',
        expiresIn: '30 minutes',
      }),
    );
    expect(result).toEqual({
      success: true,
      message: 'If an account with that email exists, password reset instructions have been sent.',
    });
    expect(result).not.toHaveProperty('data');
  });

  it('returns devResetToken only in development', async () => {
    const { auth, prisma, mail } = buildAuth('development');
    prisma.user.findUnique.mockResolvedValue(member);

    const result = await auth.forgotPassword({ email: 'priya@example.com' });
    const emailedToken = mail.sendPasswordResetEmail.mock.calls[0][0].token;

    expect(result.data).toEqual({
      devResetToken: emailedToken,
      expiresAt: expect.any(Date),
    });
  });

  it('does not reveal whether an unknown email can be reset', async () => {
    const { auth, prisma, mail } = buildAuth('development');
    prisma.user.findUnique.mockResolvedValue(null);

    const result = await auth.forgotPassword({ email: 'missing@example.com' });

    expect(mail.sendPasswordResetEmail).not.toHaveBeenCalled();
    expect(result).not.toHaveProperty('data');
  });

  it('still hides the reset token when email delivery fails', async () => {
    const { auth, prisma, mail } = buildAuth('production');
    prisma.user.findUnique.mockResolvedValue(member);
    mail.sendPasswordResetEmail.mockRejectedValue(new Error('SMTP down'));

    const result = await auth.forgotPassword({ email: 'priya@example.com' });

    expect(result).not.toHaveProperty('data');
  });

  it('marks the email verified and consumes the token', async () => {
    const { auth, prisma } = buildAuth('production');
    prisma.emailVerificationToken.findUnique.mockResolvedValue({
      id: 'token-1',
      userId: member.id,
      usedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
      user: { ...member, emailVerifiedAt: null },
    });

    const result = await auth.verifyEmail({ token: 'raw-token' });

    expect(result).toEqual({
      success: true,
      message: 'Email verified successfully',
    });
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: member.id },
        data: { emailVerifiedAt: expect.any(Date) },
      }),
    );
    expect(prisma.emailVerificationToken.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'token-1' },
        data: { usedAt: expect.any(Date) },
      }),
    );
  });

  it.each([
    ['used', { usedAt: new Date(), expiresAt: new Date(Date.now() + 60_000) }],
    ['expired', { usedAt: null, expiresAt: new Date(Date.now() - 60_000) }],
  ])('rejects a %s verification token', async (_label, tokenState) => {
    const { auth, prisma } = buildAuth('production');
    prisma.emailVerificationToken.findUnique.mockResolvedValue({
      id: 'token-1',
      userId: member.id,
      user: member,
      ...tokenState,
    });

    await expect(auth.verifyEmail({ token: 'raw-token' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('rejects an unknown verification token', async () => {
    const { auth, prisma } = buildAuth('production');
    prisma.emailVerificationToken.findUnique.mockResolvedValue(null);

    await expect(auth.verifyEmail({ token: 'missing' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects verification for a disabled account', async () => {
    const { auth, prisma } = buildAuth('production');
    prisma.emailVerificationToken.findUnique.mockResolvedValue({
      id: 'token-1',
      userId: member.id,
      usedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
      user: { ...member, status: UserStatus.DISABLED },
    });

    await expect(auth.verifyEmail({ token: 'raw-token' })).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('sends a new verification email for an unverified account', async () => {
    const { auth, prisma, mail } = buildAuth('production');
    prisma.user.findUnique.mockResolvedValue({ ...member, emailVerifiedAt: null });

    const result = await auth.resendVerification({ email: 'PRIYA@example.com' });

    expect(mail.sendVerificationEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'priya@example.com',
        expiresIn: '24 hours',
      }),
    );
    expect(prisma.emailVerificationToken.updateMany).toHaveBeenCalled();
    expect(result.success).toBe(true);
    expect(JSON.stringify(result)).not.toContain(
      mail.sendVerificationEmail.mock.calls[0][0].token,
    );
  });

  it('does not send another verification email when the address is already verified', async () => {
    const { auth, prisma, mail } = buildAuth('production');
    prisma.user.findUnique.mockResolvedValue({
      ...member,
      emailVerifiedAt: new Date(),
    });

    const verified = await auth.resendVerification({ email: 'priya@example.com' });
    prisma.user.findUnique.mockResolvedValue(null);
    const missing = await auth.resendVerification({ email: 'missing@example.com' });

    expect(mail.sendVerificationEmail).not.toHaveBeenCalled();
    expect(verified).toEqual(missing);
  });
});
