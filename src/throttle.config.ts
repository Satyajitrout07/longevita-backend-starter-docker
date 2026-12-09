export const RATE_LIMIT_MESSAGE = 'Too many requests. Please try again later.';

export const throttleDefaults = {
  ttlMs: 60_000,
  limit: 100,
  authTtlMs: 60_000,
  authLimit: 5,
} as const;

export type EnvReader = (key: string) => unknown;

export interface ThrottleConfig {
  ttlMs: number;
  limit: number;
  authTtlMs: number;
  authLimit: number;
}

function readPositiveInt(raw: unknown, fallback: number): number {
  if (raw == null) {
    return fallback;
  }
  const text = String(raw).trim();
  if (text === '') {
    return fallback;
  }
  const value = Number(text);
  if (!Number.isInteger(value) || value < 1) {
    return fallback;
  }
  return value;
}

export function readThrottleConfig(read: EnvReader): ThrottleConfig {
  const ttlMs = readPositiveInt(read('THROTTLE_TTL_MS'), throttleDefaults.ttlMs);
  const limit = readPositiveInt(read('THROTTLE_LIMIT'), throttleDefaults.limit);
  const authTtlMs = readPositiveInt(
    read('AUTH_THROTTLE_TTL_MS'),
    throttleDefaults.authTtlMs,
  );
  let authLimit = readPositiveInt(
    read('AUTH_THROTTLE_LIMIT'),
    throttleDefaults.authLimit,
  );

  if (authLimit >= limit) {
    authLimit =
      throttleDefaults.authLimit < limit
        ? throttleDefaults.authLimit
        : Math.max(1, limit - 1);
  }

  return { ttlMs, limit, authTtlMs, authLimit };
}

export function buildThrottlerOptions(read: EnvReader) {
  const settings = readThrottleConfig(read);
  return {
    errorMessage: RATE_LIMIT_MESSAGE,
    throttlers: [
      {
        name: 'default',
        ttl: settings.ttlMs,
        limit: settings.limit,
      },
    ],
  };
}
