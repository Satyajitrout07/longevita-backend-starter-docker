const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const bcrypt = require('bcrypt');

require('reflect-metadata');

const {
  BadRequestException,
  ForbiddenException,
  UnauthorizedException,
} = require('@nestjs/common');
const { Reflector } = require('@nestjs/core');
const {
  ActionItemStatus,
  BiomarkerType,
  BookingStatus,
  PlanStatus,
  UserRole,
} = require('@prisma/client');

const { RolesGuard } = require('../dist/auth/roles.guard');
const { ROLES_KEY } = require('../dist/auth/roles.decorator');
const { AuthService } = require('../dist/auth/auth.service');
const { JwtAuthGuard } = require('../dist/auth/jwt-auth.guard');
const {
  HealthTestsController,
} = require('../dist/health-tests/health-tests.controller');
const {
  HealthTestsService,
} = require('../dist/health-tests/health-tests.service');
const { UsersService } = require('../dist/users/users.service');

function createMockExecutionContext(user) {
  return {
    getHandler: () => () => {},
    getClass: () => class Dummy {},
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  };
}

describe('RolesGuard', () => {
  it('allows access when no @Roles metadata is present', () => {
    const reflector = { getAllAndOverride: () => undefined };
    const guard = new RolesGuard(reflector);
    assert.equal(guard.canActivate(createMockExecutionContext(undefined)), true);
  });

  it('throws UnauthorizedException when user is missing on role-protected route', () => {
    const reflector = {
      getAllAndOverride: (key) =>
        key === ROLES_KEY ? [UserRole.CLINIC_ADMIN] : undefined,
    };
    const guard = new RolesGuard(reflector);
    assert.throws(
      () => guard.canActivate(createMockExecutionContext(undefined)),
      UnauthorizedException,
    );
  });

  it('throws ForbiddenException when MEMBER accesses admin/doctor route', () => {
    const reflector = {
      getAllAndOverride: () => [UserRole.DOCTOR, UserRole.CLINIC_ADMIN],
    };
    const guard = new RolesGuard(reflector);
    assert.throws(
      () =>
        guard.canActivate(
          createMockExecutionContext({
            sub: 'u1',
            email: 'a@b.com',
            role: UserRole.MEMBER,
          }),
        ),
      ForbiddenException,
    );
  });

  it('allows access when user role is included in @Roles', () => {
    const reflector = {
      getAllAndOverride: () => [UserRole.DOCTOR, UserRole.CLINIC_ADMIN],
    };
    const guard = new RolesGuard(reflector);
    assert.equal(
      guard.canActivate(
        createMockExecutionContext({
          sub: 'u1',
          email: 'doc@b.com',
          role: UserRole.DOCTOR,
        }),
      ),
      true,
    );
  });
});

describe('AuthService (refresh, logout, password change & reset)', () => {
  const makeConfig = (env = 'development') => ({
    getOrThrow: (k) => (k === 'JWT_SECRET' ? 'test-secret' : ''),
    get: (k, def) => {
      if (k === 'NODE_ENV') return env;
      if (k === 'JWT_REFRESH_EXPIRES_DAYS') return '7';
      return def;
    },
  });

  const makeJwt = () => ({
    signAsync: async (payload) => `jwt.${payload.sub}.${payload.role}`,
  });

  it('registers member with Standard plan, annual assessment, and refreshToken', async () => {
    const calls = { subscription: null, actionItem: null, refreshToken: null };
    const createdUser = {
      id: 'user-1',
      fullName: 'Nihar Rnjan',
      email: 'nihar@example.com',
      mobile: null,
      dateOfBirth: null,
      gender: null,
      heightCm: null,
      profileImage: null,
      role: UserRole.MEMBER,
      status: 'ACTIVE',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const prisma = {
      user: { findUnique: async () => null },
      $transaction: async (fn) =>
        fn({
          user: { create: async () => createdUser },
          userSubscription: {
            create: async (arg) => {
              calls.subscription = arg.data;
            },
          },
          userActionItem: {
            create: async (arg) => {
              calls.actionItem = arg.data;
            },
          },
        }),
      refreshToken: {
        create: async (arg) => {
          calls.refreshToken = arg.data;
        },
      },
    };

    const service = new AuthService(prisma, makeJwt(), makeConfig());
    const res = await service.register({
      fullName: 'Nihar Rnjan',
      email: 'Nihar@Example.com',
      password: 'VeryStrongPassword123!',
    });

    assert.equal(res.success, true);
    assert.equal(res.data.accessToken, 'jwt.user-1.MEMBER');
    assert.ok(res.data.refreshToken);
    assert.equal(calls.subscription.planName, 'Standard');
    assert.equal(calls.actionItem.key, 'annual_assessment');
    assert.equal(
      calls.refreshToken.tokenHash,
      createHash('sha256').update(res.data.refreshToken).digest('hex'),
    );
  });

  it('rotates refresh token and revokes all sessions on token reuse', async () => {
    const rawToken = 'raw-refresh-token-1';
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');
    const state = {
      revokedAllForUser: false,
      revokedOldId: null,
      newTokenCreated: false,
      tokenRecord: {
        id: 'rt-1',
        userId: 'user-1',
        tokenHash,
        expiresAt: new Date(Date.now() + 60_000),
        revokedAt: null,
        user: {
          id: 'user-1',
          email: 'nihar@example.com',
          role: UserRole.MEMBER,
          status: 'ACTIVE',
        },
      },
    };

    const prisma = {
      refreshToken: {
        findUnique: async () => state.tokenRecord,
        update: async ({ where }) => {
          state.revokedOldId = where.id;
          state.tokenRecord.revokedAt = new Date();
        },
        updateMany: async ({ where }) => {
          if (where.userId === 'user-1') state.revokedAllForUser = true;
        },
        create: async () => {
          state.newTokenCreated = true;
        },
      },
    };

    const service = new AuthService(prisma, makeJwt(), makeConfig());
    const rotated = await service.refreshTokens({ refreshToken: rawToken });
    assert.equal(rotated.success, true);
    assert.equal(state.revokedOldId, 'rt-1');
    assert.equal(state.newTokenCreated, true);
    assert.notEqual(rotated.data.refreshToken, rawToken);

    // Reusing the already-revoked token must trigger reuse detection
    await assert.rejects(
      () => service.refreshTokens({ refreshToken: rawToken }),
      UnauthorizedException,
    );
    assert.equal(state.revokedAllForUser, true);
  });

  it('validates current password on changePassword and revokes sessions', async () => {
    const currentHash = await bcrypt.hash('OldPassword123!', 4);
    let updatedHash = null;
    let sessionsRevoked = false;

    const prisma = {
      user: {
        findUnique: async () => ({
          id: 'user-1',
          passwordHash: currentHash,
          status: 'ACTIVE',
        }),
        update: (arg) => {
          updatedHash = arg.data.passwordHash;
          return arg;
        },
      },
      refreshToken: {
        updateMany: () => {
          sessionsRevoked = true;
          return {};
        },
      },
      $transaction: async (ops) => ops,
    };

    const service = new AuthService(prisma, makeJwt(), makeConfig());
    await assert.rejects(
      () =>
        service.changePassword('user-1', {
          currentPassword: 'WrongPassword',
          newPassword: 'NewStrongPassword123!',
        }),
      UnauthorizedException,
    );

    const res = await service.changePassword('user-1', {
      currentPassword: 'OldPassword123!',
      newPassword: 'NewStrongPassword123!',
    });
    assert.equal(res.success, true);
    assert.ok(updatedHash);
    assert.equal(sessionsRevoked, true);
  });

  it('generates and consumes password reset token via forgotPassword/resetPassword', async () => {
    let savedResetHash = null;
    let passwordUpdated = false;
    let tokenMarkedUsed = false;

    const prisma = {
      user: {
        findUnique: async () => ({
          id: 'user-1',
          email: 'nihar@example.com',
          status: 'ACTIVE',
        }),
        update: () => {
          passwordUpdated = true;
          return {};
        },
      },
      passwordResetToken: {
        updateMany: () => ({}),
        create: ({ data }) => {
          savedResetHash = data.tokenHash;
          return data;
        },
        findUnique: async ({ where }) =>
          where.tokenHash === savedResetHash
            ? {
                id: 'prt-1',
                userId: 'user-1',
                tokenHash: savedResetHash,
                expiresAt: new Date(Date.now() + 60_000),
                usedAt: null,
                user: { id: 'user-1', status: 'ACTIVE' },
              }
            : null,
        update: () => {
          tokenMarkedUsed = true;
          return {};
        },
      },
      refreshToken: {
        updateMany: () => ({}),
      },
      $transaction: async (ops) => ops,
    };

    const service = new AuthService(prisma, makeJwt(), makeConfig('development'));
    const forgotRes = await service.forgotPassword({
      email: 'nihar@example.com',
    });
    assert.equal(forgotRes.success, true);
    assert.ok(forgotRes.data.devResetToken);

    await assert.rejects(
      () =>
        service.resetPassword({
          token: 'bad-token',
          newPassword: 'AnotherStrongPassword123!',
        }),
      BadRequestException,
    );

    const resetRes = await service.resetPassword({
      token: forgotRes.data.devResetToken,
      newPassword: 'AnotherStrongPassword123!',
    });
    assert.equal(resetRes.success, true);
    assert.equal(passwordUpdated, true);
    assert.equal(tokenMarkedUsed, true);
  });
});

describe('HealthTestsController & HealthTestsService', () => {
  it('enforces JwtAuthGuard on createBooking and RolesGuard on admin routes', () => {
    const createGuards = Reflect.getMetadata(
      '__guards__',
      HealthTestsController.prototype.createBooking,
    );
    assert.ok(Array.isArray(createGuards));
    assert.ok(createGuards.includes(JwtAuthGuard));

    const adminGuards = Reflect.getMetadata(
      '__guards__',
      HealthTestsController.prototype.listAllBookings,
    );
    assert.ok(adminGuards.includes(JwtAuthGuard));
    assert.ok(adminGuards.includes(RolesGuard));
  });

  it('persists booking to PostgreSQL with authenticated userId', async () => {
    let persisted = null;
    const prisma = {
      user: {
        findUnique: async () => ({ id: 'user-1', status: 'ACTIVE' }),
      },
      healthTestBooking: {
        create: async ({ data }) => {
          persisted = { id: 'uuid-1', ...data };
          return persisted;
        },
      },
    };

    const service = new HealthTestsService(prisma);
    const res = await service.createBooking('user-1', {
      tests: [
        {
          id: 'heart-advanced-lipid',
          name: 'Advanced Lipid & ApoB Panel',
          categoryId: 'heart-health',
        },
      ],
      collectionMode: 'Home Collection',
      preferredDate: '15 Dec 2026',
      placeholderEstimate: 95,
    });

    assert.equal(res.success, true);
    assert.equal(persisted.userId, 'user-1');
    assert.equal(persisted.status, BookingStatus.CONFIRMED);
    assert.ok(persisted.scheduledAt instanceof Date);
  });

  it('forbids MEMBER from viewing another user booking and blocks cancelling COMPLETED booking', async () => {
    const prisma = {
      healthTestBooking: {
        findUnique: async () => ({
          id: 'b1',
          userId: 'other-user',
          status: BookingStatus.COMPLETED,
        }),
      },
    };
    const service = new HealthTestsService(prisma);

    await assert.rejects(
      () => service.getBookingById('user-1', UserRole.MEMBER, 'b1'),
      ForbiddenException,
    );

    await assert.rejects(
      () => service.cancelBooking('other-user', UserRole.MEMBER, 'b1'),
      BadRequestException,
    );
  });
});

describe('UsersService.getHealthSummary', () => {
  it('aggregates real dashboard KPIs, markers, plan, messages, and nextSteps from DB', async () => {
    const now = new Date();
    const tenDaysLater = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000);
    const prisma = {
      user: {
        findUnique: async () => ({
          id: 'user-1',
          fullName: 'Nihar Rnjan',
          email: 'nihar@example.com',
          mobile: '+919999999999',
          dateOfBirth: new Date('1994-05-10'),
          gender: 'Male',
          heightCm: 175,
          profileImage: null,
          role: UserRole.MEMBER,
          status: 'ACTIVE',
          createdAt: now,
          updatedAt: now,
        }),
      },
      biomarkerReading: {
        count: async () => 2,
        findMany: async () => [
          {
            type: BiomarkerType.HEART_RATE,
            value: 72,
            secondaryValue: null,
            unit: 'bpm',
            recordedAt: now,
            source: 'Manual',
          },
          {
            type: BiomarkerType.VITAMIN_D,
            value: 38,
            secondaryValue: null,
            unit: 'ng/mL',
            recordedAt: now,
            source: 'Lab',
          },
        ],
      },
      healthTestBooking: {
        findFirst: async ({ where }) => {
          if (where.status === BookingStatus.COMPLETED) return null;
          return {
            id: 'book-1',
            bookingCode: 'book-123',
            collectionMode: 'Home Collection',
            preferredDate: '20 Dec 2026',
            scheduledAt: tenDaysLater,
            status: BookingStatus.CONFIRMED,
            tests: [{ id: 't1', name: 'Lipid Panel', categoryId: 'heart' }],
          };
        },
      },
      userSubscription: {
        findUnique: async () => ({
          planName: 'Pro Longevity',
          status: PlanStatus.ACTIVE,
          renewsAt: tenDaysLater,
        }),
      },
      careMessage: {
        count: async () => 3,
      },
      userActionItem: {
        findMany: async () => [
          {
            id: 'act-1',
            key: 'annual_assessment',
            title: 'Complete annual assessment',
            description: 'Baseline health check',
            dueDate: tenDaysLater,
            status: ActionItemStatus.PENDING,
          },
        ],
      },
    };

    const service = new UsersService(prisma);
    const res = await service.getHealthSummary('user-1');

    assert.equal(res.success, true);
    assert.equal(res.data.summary.profileComplete, true);
    assert.equal(res.data.summary.metricsRecorded, 2);
    assert.equal(res.data.summary.healthScore, 95);
    assert.ok(res.data.summary.lastCheckup);
    assert.equal(res.data.nextAppointment.bookingCode, 'book-123');
    assert.equal(res.data.plan.name, 'Pro Longevity');
    assert.equal(res.data.unreadMessages, 3);
    assert.equal(res.data.recentMarkers.heartRate.value, 72);
    assert.equal(res.data.recentMarkers.vitaminD.value, 38);
    assert.equal(res.data.recentMarkers.bloodPressure, null);
    assert.equal(res.data.nextSteps.length, 1);
    assert.equal(res.data.nextSteps[0].daysRemaining, 10);
  });
});
