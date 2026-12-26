import fs from 'node:fs';
import path from 'node:path';
import type { Request, Response } from 'express';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CLIENT_ENV } from '../src/config/env.js';
import { PAYMENT_PLATFORM_VERSION } from '../src/data/paymentCore.js';
import { getPublicRuntimeConfig } from '../server/envConfig.js';
import { opsHandler } from '../server/handlers/opsApi.js';
import {
  probeUpstashConnection,
  redactMonitoringContext,
  sendSafeSentryVerificationEvent,
} from '../server/lib/monitoring.js';
import {
  acquireDistributedLock,
  acquireJobLease,
  checkFirestoreRateLimit,
  claimIdempotencyKey,
  cleanupExpiredProtectionRecords,
  clearProtectionStateForTest,
  completeIdempotencyKey,
  recordTransactionDedup,
  releaseDistributedLock,
  releaseJobLease,
  runWithConcurrencyLimit,
  setProtectionDbAdapterForTest,
  type ProtectionDbAdapter,
} from '../server/services/firestoreProtection.js';
import {
  buildProductionReadinessSummary,
  evaluateCommercialLaunchGates,
} from '../server/services/readinessService.js';
import { clearSchedulerStateForTest } from '../server/services/automationScheduler.js';

function createInMemoryTxAdapter(): {
  adapter: ProtectionDbAdapter;
  store: Map<string, Record<string, unknown>>;
} {
  const store = new Map<string, Record<string, unknown>>();
  const key = (col: string, id: string) => `${col}/${id}`;
  let txQueue: Promise<unknown> = Promise.resolve();

  const adapter: ProtectionDbAdapter = {
    kind: 'test_adapter',
    doc: (collection, id) => ({ collection, id }),
    runTransaction: async <T>(fn: (tx: Parameters<ProtectionDbAdapter['runTransaction']>[0] extends (t: infer U) => unknown ? U : never) => Promise<T>): Promise<T> => {
      const next = txQueue.then(async () => {
        const staging = new Map<string, Record<string, unknown> | null>();
        const res = await fn({
          get: async (ref) => {
            const k = key(ref.collection, ref.id);
            const data = staging.has(k) ? staging.get(k) : store.get(k);
            return { exists: Boolean(data), data: () => (data ? { ...data } : undefined) };
          },
          set: (ref, data) => {
            staging.set(key(ref.collection, ref.id), { ...data });
          },
          delete: (ref) => {
            staging.set(key(ref.collection, ref.id), null);
          },
        });
        for (const [k, val] of staging.entries()) {
          if (val === null) store.delete(k);
          else store.set(k, val);
        }
        return res;
      });
      txQueue = next.catch(() => {});
      return next;
    },
    getDoc: async (col, id) => {
      const d = store.get(key(col, id));
      return { exists: Boolean(d), data: () => (d ? { ...d } : undefined) };
    },
    setDoc: async (col, id, data) => {
      store.set(key(col, id), { ...data });
    },
    deleteDoc: async (col, id) => {
      store.delete(key(col, id));
    },
    deleteExpired: async (col, nowMs, limit) => {
      let deleted = 0;
      for (const [k, v] of Array.from(store.entries())) {
        if (!k.startsWith(`${col}/`)) continue;
        if (deleted >= limit) break;
        if (Number(v.expiresAtMs || 0) <= nowMs) {
          store.delete(k);
          deleted++;
        }
      }
      return deleted;
    },
  };

  return { adapter, store };
}

function createMockRes() {
  let statusCode = 200;
  let body: unknown = null;
  const headers: Record<string, string> = {};
  const res = {
    setHeader: (k: string, v: string) => {
      headers[k.toLowerCase()] = v;
    },
    status: (code: number) => {
      statusCode = code;
      return res;
    },
    json: (payload: unknown) => {
      body = payload;
      return res;
    },
  } as unknown as Response;
  return {
    res,
    getStatus: () => statusCode,
    getBody: () => body as Record<string, unknown>,
  };
}

describe('Super Mega Prompt 31 Final (V6.1.0) — Cost Optimization, Firestore Protection & Readiness 3.0', () => {
  const savedEnv = { ...process.env };

  beforeEach(() => {
    clearProtectionStateForTest();
    clearSchedulerStateForTest();
  });

  afterEach(() => {
    clearProtectionStateForTest();
    clearSchedulerStateForTest();
    process.env = { ...savedEnv };
  });

  it('synchronizes V6.1.0, denies server-only collections in firestore.rules, keeps api=12 and Hobby cron', () => {
    expect(CLIENT_ENV.version).toBe('V6.1.0');
    expect(PAYMENT_PLATFORM_VERSION).toBe('V6.1.0');
    expect(getPublicRuntimeConfig().version).toBe('V6.1.0');

    const pkg = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8'));
    expect(pkg.version).toBe('6.1.0');

    const vercel = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf8'));
    expect(vercel.crons?.[0]?.path).toBe('/api/ops?action=automation_cron');
    expect(vercel.crons?.[0]?.schedule).toBe('0 2 * * *');

    const rules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
    expect(rules).toContain('match /protectionRateLimits/{docId}');
    expect(rules).toContain('match /protectionLocks/{docId}');
    expect(rules).toContain('match /protectionIdempotency/{docId}');
    expect(rules).toContain('match /protectionLeases/{docId}');
    expect(rules).toContain('match /protectionDedup/{docId}');
    expect(rules).toContain('match /schedulerLocks/{docId}');
  });

  it('enforces atomic concurrent rate limits, locks, leases, idempotency, dedup & TTL cleanup on Firestore adapter', async () => {
    const { adapter, store } = createInMemoryTxAdapter();
    setProtectionDbAdapterForTest(adapter);

    // Concurrent rate-limit requests (5 requests, limit 3 -> strictly 3 allowed, 2 rejected)
    const results = await runWithConcurrencyLimit([1, 2, 3, 4, 5], 5, () =>
      checkFirestoreRateLimit({ scope: 'checkout', identifier: 'ip-1', maxRequests: 3, windowMs: 60_000 })
    );
    expect(results.every((r) => r.backend === 'firestore')).toBe(true);
    expect(results.filter((r) => r.allowed).length).toBe(3);
    expect(results.filter((r) => !r.allowed).length).toBe(2);

    // Distributed lock owner safety
    const lockA = await acquireDistributedLock('job:reconcile', 'ownerA', 30_000);
    const lockB = await acquireDistributedLock('job:reconcile', 'ownerB', 30_000);
    expect(lockA.acquired).toBe(true);
    expect(lockB.acquired).toBe(false);
    expect(await releaseDistributedLock('job:reconcile', 'ownerB')).toBe(false);
    expect(await releaseDistributedLock('job:reconcile', 'ownerA')).toBe(true);

    // Job execution lease
    const lease1 = await acquireJobLease('cleanup', 'worker-1', 30_000);
    const lease2 = await acquireJobLease('cleanup', 'worker-2', 30_000);
    expect(lease1.acquired).toBe(true);
    expect(lease2.acquired).toBe(false);
    expect(await releaseJobLease('cleanup', 'worker-1')).toBe(true);

    // Persistent idempotency & payload conflict detection
    const c1 = await claimIdempotencyKey('order:101', 'hash_abc');
    expect(c1.status).toBe('CLAIMED');
    const cConflict = await claimIdempotencyKey('order:101', 'hash_xyz');
    expect(cConflict.status).toBe('CONFLICT_PAYLOAD_MISMATCH');
    await completeIdempotencyKey('order:101', { paid: false, status: 'PENDING_PAYMENT' });
    const cDup = await claimIdempotencyKey('order:101', 'hash_abc');
    expect(cDup.status).toBe('DUPLICATE_COMPLETED');

    // Transaction deduplication
    const d1 = await recordTransactionDedup('payos:tx_999');
    const d2 = await recordTransactionDedup('payos:tx_999');
    expect(d1.isDuplicate).toBe(false);
    expect(d2.isDuplicate).toBe(true);

    // Seed expired protection doc and verify bounded TTL cleanup
    store.set('protectionDedup/expired_doc', { expiresAtMs: Date.now() - 5000 });
    const cleaned = await cleanupExpiredProtectionRecords(50);
    expect(cleaned.backend).toBe('firestore');
    expect(cleaned.totalDeleted).toBe(1);
  });

  it('fails closed for critical rate-limit scopes when STRICT_DISTRIBUTED_PROTECTION=true and DB unavailable', async () => {
    const blocked = await checkFirestoreRateLimit({
      scope: 'auth',
      identifier: 'ip-2',
      maxRequests: 10,
      windowMs: 60_000,
      failClosedOnUnavailable: true,
    });
    expect(blocked.allowed).toBe(false);
    expect(blocked.backend).toBe('fail_closed');
  });

  it('supports Vercel Cron HTTP GET auth and runs 10 safe jobs with TTL cleanup', async () => {
    delete process.env.CRON_SECRET;
    const reqMissing = { method: 'GET', query: { action: 'automation_cron' }, headers: {} } as unknown as Request;
    const mockMissing = createMockRes();
    await opsHandler(reqMissing, mockMissing.res);
    expect(mockMissing.getStatus()).toBe(503);

    process.env.CRON_SECRET = 'cron_secret_v520_verified_test_key_001';
    const reqBad = {
      method: 'GET',
      query: { action: 'automation_cron' },
      headers: { authorization: 'Bearer wrong_token' },
    } as unknown as Request;
    const mockBad = createMockRes();
    await opsHandler(reqBad, mockBad.res);
    expect(mockBad.getStatus()).toBe(401);

    const reqOk = {
      method: 'GET',
      query: { action: 'automation_cron' },
      headers: { authorization: 'Bearer cron_secret_v520_verified_test_key_001' },
    } as unknown as Request;
    const mockOk = createMockRes();
    await opsHandler(reqOk, mockOk.res);
    expect(mockOk.getStatus()).toBe(200);
    const data = mockOk.getBody().data as { results: Array<{ jobCode: string }>; status: string };
    expect(data.status).toBe('COMPLETED');
    expect(data.results).toHaveLength(10);
  });

  it('marks Upstash OPTIONAL, distinguishes CONFIGURED vs VERIFIED for Sentry, and keeps 7 gates locked', async () => {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    process.env.SENTRY_DSN = 'https://abcdef123456@o12345.ingest.sentry.io/987654';

    const up = await probeUpstashConnection();
    expect(up.ok).toBe(true);
    expect(up.status).toBe('OPTIONAL');

    const redacted = redactMonitoringContext({
      customerEmail: 'user@example.com',
      phone: '0901234567',
      bankAccountNumber: '123456789',
      note: 'Bearer secret_jwt_xyz email user@example.com re_1234567890',
    });
    expect(redacted.customerEmail).toBe('[REDACTED]');
    expect(redacted.phone).toBe('[REDACTED]');
    expect(redacted.bankAccountNumber).toBe('[REDACTED]');
    expect(String(redacted.note)).not.toContain('secret_jwt_xyz');
    expect(String(redacted.note)).not.toContain('user@example.com');
    expect(String(redacted.note)).not.toContain('re_1234567890');

    const safeSentry = await sendSafeSentryVerificationEvent('req_test_v520');
    expect(safeSentry.ok).toBe(true);
    expect(safeSentry.status).toBe('CONFIGURED');

    const summary = buildProductionReadinessSummary();
    const upstashCard = summary.integrations.find((i) => i.id === 'upstash');
    const sentryCard = summary.integrations.find((i) => i.id === 'sentry');
    expect(upstashCard?.status).toBe('OPTIONAL');
    expect(upstashCard?.commercialBlocker).toBe(false);
    expect(sentryCard?.status).toBe('CONFIGURED');
    expect(summary.counts.optional).toBeGreaterThanOrEqual(1);
    expect(summary.counts.configured).toBeGreaterThanOrEqual(1);

    const launch = evaluateCommercialLaunchGates();
    expect(launch.canActivateCommercial).toBe(false);
    expect(launch.gates).toHaveLength(7);
  });
});
