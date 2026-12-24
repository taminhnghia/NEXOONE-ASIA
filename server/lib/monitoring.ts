import crypto from 'node:crypto';
import { checkRateLimit } from '../httpUtils.js';
import { serverLogger } from './logger.js';

/**
 * Optional Sentry & Upstash Redis integrations using pure Node.js fetch() & crypto.
 * ZERO extra npm dependencies — preserves V4.0.2 ESM/CJS stability.
 * Always fails safely to in-memory rate limiting / structured logs when unconfigured.
 */

export type RateLimitScope =
  | 'auth'
  | 'domain_check'
  | 'contact'
  | 'leads'
  | 'quotes'
  | 'checkout'
  | 'public_api'
  | 'admin_action'
  | 'ai_recommend'
  | 'webhook_provider';

export const RATE_LIMIT_POLICIES: Readonly<
  Record<RateLimitScope, { maxRequests: number; windowMs: number; failOpen: boolean; note: string }>
> = {
  auth: { maxRequests: 20, windowMs: 60_000, failOpen: false, note: 'Bảo vệ endpoint xác thực & đổi phiên.' },
  domain_check: { maxRequests: 40, windowMs: 60_000, failOpen: true, note: 'Tra cứu WHOIS/RDAP tên miền.' },
  contact: { maxRequests: 10, windowMs: 60_000, failOpen: true, note: 'Chống spam biểu mẫu liên hệ.' },
  leads: { maxRequests: 15, windowMs: 60_000, failOpen: true, note: 'Gửi lead tư vấn.' },
  quotes: { maxRequests: 15, windowMs: 60_000, failOpen: true, note: 'Tạo yêu cầu báo giá.' },
  checkout: { maxRequests: 15, windowMs: 60_000, failOpen: false, note: 'Tạo đơn & payment intent.' },
  public_api: { maxRequests: 60, windowMs: 60_000, failOpen: true, note: 'Endpoint đọc công khai.' },
  admin_action: { maxRequests: 40, windowMs: 60_000, failOpen: false, note: 'Thao tác quản trị hệ thống.' },
  ai_recommend: { maxRequests: 15, windowMs: 60_000, failOpen: true, note: 'Bảo vệ chi phí gọi AI Gemini.' },
  webhook_provider: { maxRequests: 180, windowMs: 60_000, failOpen: true, note: 'Chính sách riêng an toàn cho webhook provider đã ký số.' },
};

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

export interface ParsedSentryDsn {
  dsn: string;
  publicKey: string;
  host: string;
  projectId: string;
  storeUrl: string;
  protocol: string;
}

export function parseSentryDsn(rawDsn?: string): ParsedSentryDsn | null {
  const dsn = (rawDsn ?? process.env.SENTRY_DSN ?? '').trim();
  if (!isConfiguredEnv(dsn)) return null;
  try {
    const parsed = new URL(dsn);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const publicKey = parsed.username;
    const projectId = parsed.pathname.replace(/^\/+/, '').replace(/\/+$/, '');
    if (!publicKey || !projectId || !/^\d+$/.test(projectId)) return null;
    const host = parsed.host;
    const storeUrl = `${parsed.protocol}//${host}/api/${projectId}/store/`;
    return { dsn, publicKey, host, projectId, storeUrl, protocol: parsed.protocol };
  } catch {
    return null;
  }
}

export function isSentryConfigured(): boolean {
  return parseSentryDsn() !== null;
}

export function probeSentryConfiguration(): {
  ok: boolean;
  configured: boolean;
  status: 'PARTIAL' | 'NOT_CONFIGURED' | 'FAILED';
  host: string | null;
  projectId: string | null;
  message: string;
} {
  const raw = (process.env.SENTRY_DSN || '').trim();
  if (!isConfiguredEnv(raw)) {
    return {
      ok: false,
      configured: false,
      status: 'NOT_CONFIGURED',
      host: null,
      projectId: null,
      message: 'Chưa cấu hình SENTRY_DSN trên máy chủ.',
    };
  }
  const parsed = parseSentryDsn(raw);
  if (!parsed) {
    return {
      ok: false,
      configured: true,
      status: 'FAILED',
      host: null,
      projectId: null,
      message: 'Định dạng SENTRY_DSN không hợp lệ (cần dạng https://<key>@<host>/<project_id>).',
    };
  }
  return {
    ok: true,
    configured: true,
    status: 'PARTIAL',
    host: parsed.host,
    projectId: parsed.projectId,
    message: `SENTRY_DSN hợp lệ (host=${parsed.host}, projectId=${parsed.projectId}). Chưa tự đánh dấu VERIFIED cho tới khi xác nhận sự kiện vào Sentry dashboard.`,
  };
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
 * Never used as the sole guard for financial correctness or webhook idempotency (those require DB transactions).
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
  const safeKey = `nexo_rl:${key.replace(/[^a-zA-Z0-9_:.-]/g, '_').slice(0, 120)}`;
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

export async function checkScopedRateLimit(
  scope: RateLimitScope,
  identifier: string
): Promise<{
  allowed: boolean;
  remaining: number;
  resetInSec: number;
  backend: 'upstash_redis' | 'in_memory';
  scope: RateLimitScope;
}> {
  const policy = RATE_LIMIT_POLICIES[scope];
  const res = await checkDistributedRateLimit(
    `${scope}:${identifier}`,
    policy.maxRequests,
    policy.windowMs
  );
  return { ...res, scope };
}

const SENSITIVE_KEY_PATTERN =
  /password|secret|token|authorization|cookie|api[-_]?key|private[-_]?key|checksum|card|cvv|email/i;

export function redactMonitoringContext(
  input: Record<string, unknown> | undefined
): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  if (!input) return out;
  for (const [k, v] of Object.entries(input)) {
    if (SENSITIVE_KEY_PATTERN.test(k)) {
      out[k] = '[REDACTED]';
      continue;
    }
    if (typeof v === 'string') {
      out[k] = v.slice(0, 200);
    } else if (typeof v === 'number' || typeof v === 'boolean') {
      out[k] = v;
    }
  }
  return out;
}

export interface SentryReportContext {
  event: string;
  requestId?: string;
  errorCode?: string;
  statusCode?: number;
  category?: 'backend' | 'serverless' | 'firebase' | 'payment' | 'email' | 'job' | 'security';
  level?: 'error' | 'warning' | 'info';
  extra?: Record<string, unknown>;
}

/**
 * Redacted Sentry Store API reporter using pure Node.js fetch() (official Sentry HTTP Store ingestion).
 * Never transmits secrets, tokens, raw cookies, payment card data, or full customer emails.
 */
export function reportServerErrorToSentry(context: SentryReportContext): {
  dispatched: boolean;
  eventId: string | null;
  reason: string;
} {
  const parsed = parseSentryDsn();
  if (!parsed) {
    return { dispatched: false, eventId: null, reason: 'NOT_CONFIGURED' };
  }

  const eventId = crypto.randomBytes(16).toString('hex');
  const redactedExtra = redactMonitoringContext(context.extra);

  serverLogger.info('sentry_event_recorded', {
    eventId,
    event: context.event,
    category: context.category || 'backend',
    requestId: context.requestId || 'none',
    errorCode: context.errorCode || 'UNKNOWN',
    statusCode: context.statusCode ?? 500,
  });

  // Skip real outbound network call inside automated test runners
  if (process.env.VITEST || process.env.NODE_ENV === 'test') {
    return { dispatched: true, eventId, reason: 'TEST_MODE_LOGGED_ONLY' };
  }

  const payload = {
    event_id: eventId,
    timestamp: new Date().toISOString(),
    platform: 'node',
    level: context.level || 'error',
    release: 'nexo-one-asia@5.1.0',
    environment: process.env.APP_ENV || process.env.VERCEL_ENV || 'production',
    message: { formatted: `[${context.category || 'backend'}] ${context.event} (${context.errorCode || 'UNKNOWN'})` },
    tags: {
      category: context.category || 'backend',
      errorCode: context.errorCode || 'UNKNOWN',
      statusCode: String(context.statusCode ?? 500),
      businessMode: process.env.BUSINESS_MODE || 'precommercial',
    },
    extra: {
      requestId: context.requestId || 'none',
      ...redactedExtra,
    },
  };

  // Fire-and-forget non-blocking dispatch with strict timeout
  void fetch(parsed.storeUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Sentry-Auth': `Sentry sentry_version=7, sentry_key=${parsed.publicKey}, sentry_client=nexo-node/5.1.0`,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(2500),
  }).catch(() => {
    serverLogger.warn('sentry_ingest_failed', { eventId });
  });

  return { dispatched: true, eventId, reason: 'DISPATCHED_TO_SENTRY_STORE' };
}
