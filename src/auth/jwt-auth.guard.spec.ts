import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserRole, UserStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from './jwt-auth.guard';

type GuardUser = {
  id: string;
  email: string;
  role: UserRole;
  status: UserStatus;
};

const activeUser: GuardUser = {
  id: 'user-1',
  email: 'member@longevita.test',
  role: UserRole.DOCTOR,
  status: UserStatus.ACTIVE,
};

/**
 * Builds the HTTP context the guard reads.
 * The token role is intentionally stale so tests can show the database role wins.
 */
function buildContext(authorization?: string) {
  const request: {
    headers: { authorization?: string };
    user?: { sub: string; email: string; role: UserRole };
  } = { headers: {} };

  if (authorization) {
    request.headers.authorization = authorization;
  }

  const context = {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as ExecutionContext;

  return { context, request };
}

function buildGuard(user: GuardUser | null, verify: () => Promise<unknown>) {
  const jwt = {
    verifyAsync: jest.fn(verify),
  } as unknown as JwtService;
  const config = {
    getOrThrow: () => 'test-secret',
  } as unknown as ConfigService;
  const prisma = {
    user: {
      findUnique: jest.fn(async () => user),
    },
  } as unknown as PrismaService;

  return new JwtAuthGuard(jwt, config, prisma);
}

describe('JwtAuthGuard', () => {
  const validToken = async () => ({
    sub: activeUser.id,
    email: 'old@longevita.test',
    role: UserRole.MEMBER,
  });

  it('allows an active user and uses the current database role', async () => {
    const guard = buildGuard(activeUser, validToken);
    const { context, request } = buildContext('Bearer valid-token');

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toEqual({
      sub: activeUser.id,
      email: activeUser.email,
      role: UserRole.DOCTOR,
    });
  });

  it('rejects a disabled user before the token expires', async () => {
    const guard = buildGuard(
      { ...activeUser, status: UserStatus.DISABLED },
      validToken,
    );
    const { context } = buildContext('Bearer valid-token');

    await expect(guard.canActivate(context)).rejects.toThrow(
      new UnauthorizedException('This account is disabled'),
    );
  });

  it('rejects a missing user', async () => {
    const guard = buildGuard(null, validToken);
    const { context } = buildContext('Bearer valid-token');

    await expect(guard.canActivate(context)).rejects.toThrow(
      new UnauthorizedException('User is unavailable'),
    );
  });

  it('rejects an invalid or expired token', async () => {
    const guard = buildGuard(activeUser, async () => {
      throw new Error('jwt expired');
    });
    const { context } = buildContext('Bearer expired-token');

    await expect(guard.canActivate(context)).rejects.toThrow(
      new UnauthorizedException('Invalid or expired access token'),
    );
  });
});
