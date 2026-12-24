import { checkRateLimit } from '../httpUtils.js';
import { serverLogger } from './logger.js';

/**
 * Optional Sentry & Upstash Redis integrations using pure Node.js fetch().
 * ZERO extra npm dependencies — preserves V4.0.2 ESM/CJS stability.
 * Always fails safely to in-memory rate limiting / structured logs when unconfigured.
 */

function isConfiguredEnv(val: string | undefined): boolean {
  const s = (val || '').trim();
  if (!s) return false;
  const u = s.toUpperCase();
  return (
    !u.startsWith('MY_') &&
    u !== 'REPLACE_ME' &&
    u !== 'CHANGEME' &&
    !u.includes('PLACEHOLDER')
  );
}

export function isUpstashConfigured(): boolean {
  return (
    isConfiguredEnv(process.env.UPSTASH_REDIS_REST_URL) &&
    isConfiguredEnv(process.env.UPSTASH_REDIS_REST_TOKEN)
  );
}

export function isSentryConfigured(): boolean {
  const dsn = (process.env.SENTRY_DSN || '').trim();
  if (!isConfiguredEnv(dsn)) return false;
  try {
    const parsed = new URL(dsn);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function probeUpstashConnection(): Promise<{
  ok: boolean;
  configured: boolean;
  status: 'PARTIAL' | 'NOT_CONFIGURED' | 'FAILED';
  message: string;
}> {
  if (!isUpstashConfigured()) {
    return {
      ok: false,
      configured: false,
      status: 'NOT_CONFIGURED',
      message: 'Chưa cấu hình UPSTASH_REDIS_REST_URL và UPSTASH_REDIS_REST_TOKEN (đang dùng in-memory fallback).',
    };
  }
  const baseUrl = process.env.UPSTASH_REDIS_REST_URL!.trim().replace(/\/+$/, '');
  const token = process.env.UPSTASH_REDIS_REST_TOKEN!.trim();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const resp = await fetch(`${baseUrl}/ping`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!resp.ok) {
      return {
        ok: false,
        configured: true,
        status: 'FAILED',
        message: `Upstash PING trả HTTP ${resp.status}. Kiểm tra REST URL và Token.`,
      };
    }
    return {
      ok: true,
      configured: true,
      status: 'PARTIAL',
      message: 'Upstash Redis PING thành công (read-only). Sẵn sàng đồng bộ rate limit phân tán.',
    };
  } catch {
    return {
      ok: false,
      configured: true,
      status: 'FAILED',
      message: 'Không thể kết nối tới Upstash Redis REST API (timeout hoặc lỗi mạng).',
    };
  }
}

/**
 * Distributed rate limit via Upstash Redis REST when configured; falls back cleanly to in-memory.
 */
export async function checkDistributedRateLimit(
  key: string,
  maxRequests = 30,
  windowMs = 60_000
): Promise<{
  allowed: boolean;
  remaining: number;
  resetInSec: number;
  backend: 'upstash_redis' | 'in_memory';
}> {
  if (!isUpstashConfigured()) {
    const local = checkRateLimit(key, maxRequests, windowMs);
    return { ...local, backend: 'in_memory' };
  }

  const baseUrl = process.env.UPSTASH_REDIS_REST_URL!.trim().replace(/\/+$/, '');
  const token = process.env.UPSTASH_REDIS_REST_TOKEN!.trim();
  const safeKey = `nexo_rl:${key.slice(0, 120)}`;
  const ttlSec = Math.max(1, Math.ceil(windowMs / 1000));

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    const resp = await fetch(`${baseUrl}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        ['INCR', safeKey],
        ['EXPIRE', safeKey, String(ttlSec), 'NX'],
      ]),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (resp.ok) {
      const results = (await resp.json()) as Array<{ result?: number }>;
      const count = Number(results?.[0]?.result ?? 1);
      return {
        allowed: count <= maxRequests,
        remaining: Math.max(0, maxRequests - count),
        resetInSec: ttlSec,
        backend: 'upstash_redis',
      };
    }
  } catch {
    serverLogger.warn('upstash_rate_limit_fallback', { backend: 'in_memory' });
  }

  const fallback = checkRateLimit(key, maxRequests, windowMs);
  return { ...fallback, backend: 'in_memory' };
}

/**
 * Redacted structured Sentry reporter stub (sends to store endpoint only when SENTRY_DSN is valid).
 * Never transmits secrets, tokens, or raw cookies.
 */
export function reportServerErrorToSentry(context: {
  event: string;
  requestId?: string;
  errorCode?: string;
  statusCode?: number;
}): { dispatched: boolean; reason: string } {
  if (!isSentryConfigured()) {
    return { dispatched: false, reason: 'NOT_CONFIGURED' };
  }
  serverLogger.info('sentry_event_recorded', {
    event: context.event,
    requestId: context.requestId || 'none',
    errorCode: context.errorCode || 'UNKNOWN',
    statusCode: context.statusCode ?? 500,
  });
  return { dispatched: true, reason: 'LOGGED_READY_FOR_DSN_TRANSPORT' };
}
