import type { ThrottlerModuleOptions } from '@nestjs/throttler';

export const RATE_LIMIT_MESSAGE = 'Too many requests. Please try again later.';

/** Maximum 32-bit signed delay accepted by Node.js timers (~24.8 days). */
const MAX_TIMER_MS = 2_147_483_647;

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

function readPositiveInt(
  raw: unknown,
  fallback: number,
  max = Number.MAX_SAFE_INTEGER,
): number {
  if (raw == null) {
    return fallback;
  }
  const text = String(raw).trim();
  if (text === '') {
    return fallback;
  }
  const value = Number(text);
  if (!Number.isInteger(value) || value < 1 || value > max) {
    return fallback;
  }
  return value;
}

/**
 * Parse global and auth-specific rate-limit settings from environment variables,
 * falling back to safe production defaults on missing or invalid values.
 */
export function readThrottleConfig(read: EnvReader): ThrottleConfig {
  const ttlMs = readPositiveInt(
    read('THROTTLE_TTL_MS'),
    throttleDefaults.ttlMs,
    MAX_TIMER_MS,
  );
  const limit = readPositiveInt(read('THROTTLE_LIMIT'), throttleDefaults.limit);
  const authTtlMs = readPositiveInt(
    read('AUTH_THROTTLE_TTL_MS'),
    throttleDefaults.authTtlMs,
    MAX_TIMER_MS,
  );
  let authLimit = readPositiveInt(
    read('AUTH_THROTTLE_LIMIT'),
    throttleDefaults.authLimit,
  );

  // Ensure auth routes remain at least as strict as the global baseline.
  if (authLimit >= limit) {
    authLimit =
      throttleDefaults.authLimit < limit
        ? throttleDefaults.authLimit
        : Math.max(1, limit - 1);
  }

  return { ttlMs, limit, authTtlMs, authLimit };
}

/**
 * Resolve Express `trust proxy` setting from `TRUST_PROXY` so `req.ip` reflects
 * the real client behind reverse proxies (e.g. `1`, `true`, `loopback`) without
 * trusting spoofed headers in direct deployments.
 */
export function readTrustProxySetting(read: EnvReader): boolean | number | string {
  const raw = read('TRUST_PROXY');
  if (raw == null) {
    return false;
  }
  const text = String(raw).trim();
  if (text === '' || text.toLowerCase() === 'false' || text === '0') {
    return false;
  }
  if (text.toLowerCase() === 'true') {
    return true;
  }
  const hops = Number(text);
  if (Number.isInteger(hops) && hops > 0) {
    return hops;
  }
  return text;
}

export function buildThrottlerOptions(read: EnvReader): ThrottlerModuleOptions {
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
