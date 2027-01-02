import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Prisma, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../notifications/mail.service';
import { isDevResetTokenAllowed } from '../notifications/mail.config';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { ResendVerificationDto } from './dto/resend-verification.dto';
import { STARTER_PLAN_CODE } from '../subscriptions/plan.util';

const BCRYPT_ROUNDS = 12;
const RESET_TOKEN_TTL_MINUTES = 30;
const EMAIL_VERIFICATION_TTL_HOURS = 24;
const ANNUAL_ASSESSMENT_DUE_DAYS = 10;
const RESET_EMAIL_EXPIRES_IN = `${RESET_TOKEN_TTL_MINUTES} minutes`;
const VERIFICATION_EMAIL_EXPIRES_IN = `${EMAIL_VERIFICATION_TTL_HOURS} hours`;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly mail: MailService,
  ) {}

  // Safe field selection to ensure passwordHash is never returned
  private readonly safeUserSelect = {
    id: true,
    fullName: true,
    email: true,
    mobile: true,
    dateOfBirth: true,
    gender: true,
    heightCm: true,
    profileImage: true,
    role: true,
    status: true,
    emailVerifiedAt: true,
    createdAt: true,
    updatedAt: true,
  } as const;

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const assessmentDueDate = new Date(
      Date.now() + ANNUAL_ASSESSMENT_DUE_DAYS * 24 * 60 * 60 * 1000,
    );

    const { user, verificationToken } = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          fullName: dto.fullName.trim(),
          email,
          passwordHash,
          role: UserRole.MEMBER,
        },
        select: this.safeUserSelect,
      });

      const defaultPlan =
        (await tx.plan.findUnique({ where: { code: STARTER_PLAN_CODE } })) ??
        (await tx.plan.findFirst({
          orderBy: [{ priceMonthly: 'asc' }, { code: 'asc' }],
        }));
      if (!defaultPlan) {
        throw new BadRequestException(
          'No membership plan is available. Add a plan before registering members.',
        );
      }

      await tx.userSubscription.create({
        data: {
          userId: created.id,
          planId: defaultPlan.id,
          planName: defaultPlan.name,
          status: 'ACTIVE',
        },
      });

      await tx.userActionItem.create({
        data: {
          userId: created.id,
          key: 'annual_assessment',
          title: 'Complete annual assessment',
          description:
            'Complete your annual preventive health and lifestyle assessment',
          dueDate: assessmentDueDate,
          status: 'PENDING',
        },
      });

      const verificationToken = await this.issueEmailVerificationToken(tx, created.id);
      return { user: created, verificationToken };
    });

    await this.deliverEmail(() =>
      this.mail.sendWelcomeEmail({
        to: user.email,
        email: user.email,
        fullName: user.fullName,
        token: verificationToken,
        expiresIn: VERIFICATION_EMAIL_EXPIRES_IN,
      }),
    );

    const tokens = await this.issueTokenPair(user);

    return {
      success: true,
      message: 'Registration successful',
      data: { user, ...tokens },
    };
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password');
    }
    if (user.status !== 'ACTIVE') {
      throw new UnauthorizedException('This account is disabled');
    }

    const safeUser = {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      mobile: user.mobile,
      dateOfBirth: user.dateOfBirth,
      gender: user.gender,
      heightCm: user.heightCm,
      profileImage: user.profileImage,
      role: user.role,
      status: user.status,
      emailVerifiedAt: user.emailVerifiedAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    const tokens = await this.issueTokenPair(safeUser);

    return {
      success: true,
      message: 'Login successful',
      data: { user: safeUser, ...tokens },
    };
  }

  async refreshTokens(dto: RefreshTokenDto) {
    const tokenHash = this.hashOpaqueToken(dto.refreshToken);
    const existing = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: { select: this.safeUserSelect } },
    });

    if (!existing) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Reuse detection: if a rotated/revoked token is replayed, revoke all user sessions
    if (existing.revokedAt) {
      await this.prisma.refreshToken.updateMany({
        where: { userId: existing.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Refresh token has been revoked');
    }

    if (existing.expiresAt <= new Date()) {
      throw new UnauthorizedException('Refresh token has expired');
    }

    if (existing.user.status !== 'ACTIVE') {
      throw new UnauthorizedException('This account is disabled');
    }

    await this.prisma.refreshToken.update({
      where: { id: existing.id },
      data: { revokedAt: new Date() },
    });

    const tokens = await this.issueTokenPair(existing.user);

    return {
      success: true,
      message: 'Token refreshed successfully',
      data: { user: existing.user, ...tokens },
    };
  }

  async logout(dto: RefreshTokenDto) {
    const tokenHash = this.hashOpaqueToken(dto.refreshToken);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    return {
      success: true,
      message: 'Logged out successfully',
    };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.status !== 'ACTIVE') {
      throw new UnauthorizedException('User is unavailable');
    }

    const isCurrentValid = await bcrypt.compare(
      dto.currentPassword,
      user.passwordHash,
    );
    if (!isCurrentValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        'New password must be different from current password',
      );
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, BCRYPT_ROUNDS);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { passwordHash },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    return {
      success: true,
      message: 'Password updated successfully. Please log in again.',
    };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });

    const genericMessage =
      'If an account with that email exists, password reset instructions have been sent.';

    if (!user || user.status !== 'ACTIVE') {
      return { success: true, message: genericMessage };
    }

    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = this.hashOpaqueToken(rawToken);
    const expiresAt = new Date(
      Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000,
    );

    await this.prisma.$transaction([
      this.prisma.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() },
      }),
      this.prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      }),
    ]);

    await this.deliverEmail(() =>
      this.mail.sendPasswordResetEmail({
        to: user.email,
        fullName: user.fullName,
        token: rawToken,
        expiresIn: RESET_EMAIL_EXPIRES_IN,
      }),
    );

    return {
      success: true,
      message: genericMessage,
      ...(this.allowsDevResetToken() && {
        data: {
          devResetToken: rawToken,
          expiresAt,
        },
      }),
    };
  }

  async verifyEmail(dto: VerifyEmailDto) {
    const tokenHash = this.hashOpaqueToken(dto.token.trim());
    const record = await this.prisma.emailVerificationToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!record || record.usedAt !== null || record.expiresAt <= new Date()) {
      throw new BadRequestException('Invalid or expired verification token');
    }

    if (record.user.status !== 'ACTIVE') {
      throw new UnauthorizedException('This account is disabled');
    }

    const verifiedAt = record.user.emailVerifiedAt ?? new Date();

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: record.userId },
        data: { emailVerifiedAt: verifiedAt },
      }),
      this.prisma.emailVerificationToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
    ]);

    return {
      success: true,
      message: 'Email verified successfully',
    };
  }

  async resendVerification(dto: ResendVerificationDto) {
    const email = dto.email.trim().toLowerCase();
    const message =
      'If an account with that email exists and still needs verification, a verification email has been sent.';

    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || user.status !== 'ACTIVE' || user.emailVerifiedAt) {
      return { success: true, message };
    }

    const rawToken = await this.prisma.$transaction((tx) =>
      this.issueEmailVerificationToken(tx, user.id),
    );

    await this.deliverEmail(() =>
      this.mail.sendVerificationEmail({
        to: user.email,
        fullName: user.fullName,
        token: rawToken,
        expiresIn: VERIFICATION_EMAIL_EXPIRES_IN,
      }),
    );

    return { success: true, message };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const tokenHash = this.hashOpaqueToken(dto.token);
    const resetRecord = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (
      !resetRecord ||
      resetRecord.usedAt !== null ||
      resetRecord.expiresAt <= new Date()
    ) {
      throw new BadRequestException('Invalid or expired password reset token');
    }

    if (resetRecord.user.status !== 'ACTIVE') {
      throw new UnauthorizedException('This account is disabled');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, BCRYPT_ROUNDS);
    const now = new Date();

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: resetRecord.userId },
        data: { passwordHash },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: resetRecord.id },
        data: { usedAt: now },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId: resetRecord.userId, revokedAt: null },
        data: { revokedAt: now },
      }),
    ]);

    return {
      success: true,
      message: 'Password has been reset successfully',
    };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: this.safeUserSelect,
    });
    if (!user || user.status !== 'ACTIVE') {
      throw new UnauthorizedException('User is unavailable');
    }
    return { success: true, data: user };
  }

  private async issueTokenPair(user: {
    id: string;
    email: string;
    role: UserRole;
  }) {
    const accessToken = await this.signAccessToken(user);
    const refreshToken = randomBytes(48).toString('hex');
    const tokenHash = this.hashOpaqueToken(refreshToken);

    const refreshDays = Number(
      this.config.get<string>('JWT_REFRESH_EXPIRES_DAYS', '7'),
    );
    const ttlDays = Number.isFinite(refreshDays) && refreshDays > 0 ? refreshDays : 7;
    const expiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000);

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    return { accessToken, refreshToken };
  }

  private signAccessToken(user: { id: string; email: string; role: UserRole }) {
    return this.jwt.signAsync(
      { sub: user.id, email: user.email, role: user.role },
      { secret: this.config.getOrThrow<string>('JWT_SECRET') },
    );
  }

  private hashOpaqueToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  /** Raw reset tokens are returned only for local development and automated tests. */
  private allowsDevResetToken(): boolean {
    return isDevResetTokenAllowed(this.config.get<string>('NODE_ENV'));
  }

  /**
   * Stores a new verification token and invalidates older unused tokens.
   * The raw token is returned to the caller so it can be emailed. It is not stored.
   */
  private async issueEmailVerificationToken(
    tx: Prisma.TransactionClient,
    userId: string,
  ): Promise<string> {
    const rawToken = randomBytes(32).toString('hex');
    const now = new Date();

    await tx.emailVerificationToken.updateMany({
      where: { userId, usedAt: null },
      data: { usedAt: now },
    });
    await tx.emailVerificationToken.create({
      data: {
        userId,
        tokenHash: this.hashOpaqueToken(rawToken),
        expiresAt: new Date(now.getTime() + EMAIL_VERIFICATION_TTL_HOURS * 60 * 60 * 1000),
      },
    });

    return rawToken;
  }

  /** Email delivery must not change the API result or reveal the token. */
  private async deliverEmail(send: () => Promise<void>): Promise<void> {
    try {
      await send();
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'Unknown mail error';
      this.logger.error(`Email delivery failed: ${reason}`);
    }
  }
}
