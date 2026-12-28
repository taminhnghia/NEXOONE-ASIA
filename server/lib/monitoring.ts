import crypto from 'node:crypto';
import { checkRateLimit } from '../httpUtils.js';
import { serverLogger } from './logger.js';
import { checkFirestoreRateLimit } from '../services/firestoreProtection.js';

/**
 * NEXO ONE ASIA V6.3.2 — Optional Sentry & Upstash Redis + Firestore Protection integrations.
 * Pure Node.js fetch() & crypto — ZERO extra npm dependencies (preserves V4.0.2 ESM/CJS stability).
 *
 * Distributed Rate-Limit Chain:
 *   1. Upstash Redis REST (optional accelerator when configured)
 *   2. Firestore Distributed Protection Engine (atomic partitioned transaction, zero Upstash cost)
 *   3. In-memory fallback (low-risk dev/non-critical only; fail-closed available for critical scopes)
 */

export type RateLimitBackend = 'upstash_redis' | 'firestore' | 'in_memory' | 'fail_closed';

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
  status: 'CONFIGURED' | 'PARTIAL' | 'NOT_CONFIGURED' | 'FAILED';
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
      message: 'Chưa phát hiện SENTRY_DSN trong runtime hiện tại.',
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
    status: 'CONFIGURED',
    host: parsed.host,
    projectId: parsed.projectId,
    message: `SENTRY_DSN hợp lệ (host=${parsed.host}, projectId=${parsed.projectId}, endpoint=/api/${parsed.projectId}/store/). Chưa tự đánh dấu VERIFIED cho tới khi xác nhận nhận event thực tế trên Sentry dashboard.`,
  };
}

export async function probeUpstashConnection(): Promise<{
  ok: boolean;
  configured: boolean;
  status: 'OPTIONAL' | 'CONFIGURED' | 'NOT_CONFIGURED' | 'FAILED';
  message: string;
}> {
  if (!isUpstashConfigured()) {
    return {
      ok: true,
      configured: false,
      status: 'OPTIONAL',
      message: 'Upstash Redis là tùy chọn (không bắt buộc trong V6.3.2). Hệ thống dùng Firestore Distributed Protection Engine khi Firebase Admin sẵn sàng.',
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
      status: 'CONFIGURED',
      message: 'Upstash Redis PING thành công (read-only). Sẵn sàng tăng tốc rate limit phân tán.',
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
 * Provider-based distributed rate limiting:
 *   Upstash Redis -> Firestore Distributed Protection -> In-memory (or fail-closed when strict).
 */
export async function checkDistributedRateLimit(
  key: string,
  maxRequests = 30,
  windowMs = 60_000,
  options?: { scope?: string; failClosedOnUnavailable?: boolean }
): Promise<{
  allowed: boolean;
  remaining: number;
  resetInSec: number;
  backend: RateLimitBackend;
}> {
  const scope = options?.scope || 'generic';
  const failClosed = Boolean(options?.failClosedOnUnavailable);

  if (isUpstashConfigured()) {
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
      serverLogger.warn('upstash_rate_limit_fallback', { fallback: 'firestore' });
    }
  }

  // Tier 2: Firestore Distributed Protection Engine (when Admin DB or test adapter is active)
  const fsRes = await checkFirestoreRateLimit({
    scope,
    identifier: key,
    maxRequests,
    windowMs,
    failClosedOnUnavailable: failClosed,
  });

  if (fsRes.backend === 'firestore') {
    return {
      allowed: fsRes.allowed,
      remaining: fsRes.remaining,
      resetInSec: fsRes.resetInSec,
      backend: 'firestore',
    };
  }
  if (fsRes.backend === 'fail_closed') {
    return {
      allowed: false,
      remaining: 0,
      resetInSec: fsRes.resetInSec,
      backend: 'fail_closed',
    };
  }

  // Tier 3: In-memory fallback (low-risk dev/non-financial only)
  const local = checkRateLimit(key, maxRequests, windowMs);
  return { ...local, backend: 'in_memory' };
}

export async function checkScopedRateLimit(
  scope: RateLimitScope,
  identifier: string
): Promise<{
  allowed: boolean;
  remaining: number;
  resetInSec: number;
  backend: RateLimitBackend;
  scope: RateLimitScope;
}> {
  const policy = RATE_LIMIT_POLICIES[scope];
  const strictMode = (process.env.STRICT_DISTRIBUTED_PROTECTION || '').trim().toLowerCase() === 'true';
  const res = await checkDistributedRateLimit(
    `${scope}:${identifier}`,
    policy.maxRequests,
    policy.windowMs,
    {
      scope,
      failClosedOnUnavailable: strictMode && !policy.failOpen,
    }
  );
  return { ...res, scope };
}

const SENSITIVE_KEY_PATTERN =
  /password|secret|token|authorization|cookie|api[-_]?key|private[-_]?key|checksum|card|cvv|email|phone|address|bank|account[-_]?number|tax[-_]?code|customer[-_]?name|full[-_]?name/i;

function scrubSensitiveString(val: string): string {
  return val
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
    .replace(/\b(re|whsec|sk|pk)_[A-Za-z0-9_\-]{8,}\b/g, '$1_[REDACTED]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[EMAIL_REDACTED]')
    .slice(0, 200);
}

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
      out[k] = scrubSensitiveString(v);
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

function getEffectiveSampleRate(level: 'error' | 'warning' | 'info'): number {
  if (level === 'error') return 1.0;
  const parsed = Number(process.env.SENTRY_SAMPLE_RATE ?? '0.2');
  if (!Number.isFinite(parsed)) return 0.2;
  return Math.max(0, Math.min(1, parsed));
}

function buildSentryPayload(context: SentryReportContext, eventId: string): Record<string, unknown> {
  const redactedExtra = redactMonitoringContext(context.extra);
  return {
    event_id: eventId,
    timestamp: new Date().toISOString(),
    platform: 'node',
    level: context.level || 'error',
    release: 'nexo-one-asia@6.3.2',
    environment: process.env.APP_ENV || process.env.VERCEL_ENV || 'production',
    message: {
      formatted: `[${context.category || 'backend'}] ${scrubSensitiveString(context.event)} (${context.errorCode || 'UNKNOWN'})`,
    },
    tags: {
      category: context.category || 'backend',
      errorCode: context.errorCode || 'UNKNOWN',
      statusCode: String(context.statusCode ?? 500),
      businessMode: process.env.BUSINESS_MODE || 'precommercial',
      correlationId: context.requestId || 'none',
    },
    extra: {
      requestId: context.requestId || 'none',
      ...redactedExtra,
    },
  };
}

/**
 * Redacted Sentry Store API reporter using pure Node.js fetch() (official Sentry HTTP Store ingestion).
 * Never transmits secrets, auth headers, cookies, customer PII, or financial account data.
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

  const level = context.level || 'error';
  const sampleRate = getEffectiveSampleRate(level);
  if (sampleRate < 1 && Math.random() > sampleRate) {
    return { dispatched: false, eventId: null, reason: 'SAMPLED_OUT' };
  }

  const eventId = crypto.randomBytes(16).toString('hex');

  serverLogger.info('sentry_event_recorded', {
    eventId,
    event: context.event,
    category: context.category || 'backend',
    requestId: context.requestId || 'none',
    errorCode: context.errorCode || 'UNKNOWN',
    statusCode: context.statusCode ?? 500,
  });

  if (process.env.VITEST || process.env.NODE_ENV === 'test') {
    return { dispatched: true, eventId, reason: 'TEST_MODE_LOGGED_ONLY' };
  }

  const payload = buildSentryPayload(context, eventId);

  void fetch(parsed.storeUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Sentry-Auth': `Sentry sentry_version=7, sentry_key=${parsed.publicKey}, sentry_client=nexo-node/6.3.2`,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(2500),
  }).catch(() => {
    serverLogger.warn('sentry_ingest_failed', { eventId });
  });

  return { dispatched: true, eventId, reason: 'DISPATCHED_TO_SENTRY_STORE' };
}

/**
 * Controlled, owner-triggered Sentry delivery verification (info level, zero PII/secrets).
 */
export async function sendSafeSentryVerificationEvent(requestId: string): Promise<{
  ok: boolean;
  eventId: string | null;
  httpStatus: number | null;
  status: 'CONFIGURED' | 'NOT_CONFIGURED' | 'FAILED';
  message: string;
}> {
  const parsed = parseSentryDsn();
  if (!parsed) {
    return {
      ok: false,
      eventId: null,
      httpStatus: null,
      status: 'NOT_CONFIGURED',
      message: 'Chưa phát hiện SENTRY_DSN trên máy chủ.',
    };
  }
  const eventId = crypto.randomBytes(16).toString('hex');
  if (process.env.VITEST || process.env.NODE_ENV === 'test') {
    return {
      ok: true,
      eventId,
      httpStatus: null,
      status: 'CONFIGURED',
      message: 'Đã kiểm tra định dạng DSN & payload Sentry an toàn (chế độ test không gọi mạng ngoài).',
    };
  }

  const payload = buildSentryPayload(
    {
      event: 'nexo_readiness_safe_verification',
      requestId,
      errorCode: 'SAFE_PING',
      statusCode: 200,
      category: 'backend',
      level: 'info',
      extra: { source: 'production_readiness_center_3' },
    },
    eventId
  );

  try {
    const resp = await fetch(parsed.storeUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Sentry-Auth': `Sentry sentry_version=7, sentry_key=${parsed.publicKey}, sentry_client=nexo-node/6.3.2`,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(4000),
    });
    if (!resp.ok) {
      return {
        ok: false,
        eventId,
        httpStatus: resp.status,
        status: 'FAILED',
        message: `Sentry Store API trả HTTP ${resp.status}. Kiểm tra lại SENTRY_DSN.`,
      };
    }
    return {
      ok: true,
      eventId,
      httpStatus: resp.status,
      status: 'CONFIGURED',
      message: `Sentry chấp nhận event kiểm chứng (HTTP ${resp.status}, eventId=${eventId}). Hãy xác nhận hiển thị trên Sentry Dashboard trước khi đánh dấu VERIFIED.`,
    };
  } catch {
    return {
      ok: false,
      eventId,
      httpStatus: null,
      status: 'FAILED',
      message: 'Không kết nối được tới Sentry Store API (timeout hoặc lỗi mạng).',
    };
  }
}
