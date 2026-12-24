import crypto from 'node:crypto';
import { serverLogger } from '../lib/logger.js';

/**
 * NEXO ONE ASIA V5.2.0 — Firestore Distributed Protection Engine
 *
 * Cost-optimized, zero-extra-dependency distributed safeguards built on Firestore
 * transactions, with optional Upstash Redis acceleration when configured.
 *
 * Collections (strictly server-side Admin SDK only — denied to all public clients in firestore.rules):
 *   - protectionRateLimits
 *   - protectionLocks
 *   - protectionIdempotency
 *   - protectionLeases
 *   - protectionDedup
 */

export type ProtectionProvider = 'upstash_redis' | 'firestore' | 'in_memory_fallback';

export const PROTECTION_COLLECTIONS = {
  rateLimits: 'protectionRateLimits',
  locks: 'protectionLocks',
  idempotency: 'protectionIdempotency',
  leases: 'protectionLeases',
  dedup: 'protectionDedup',
} as const;

const DEFAULT_MAX_TX_RETRIES = 3;
const DEFAULT_LOCK_TTL_MS = 5 * 60_000;
const DEFAULT_IDEMPOTENCY_TTL_MS = 24 * 60 * 60_000;
const DEFAULT_DEDUP_TTL_MS = 7 * 24 * 60 * 60_000;

export interface ProtectionDocSnapshot {
  exists: boolean;
  data: () => Record<string, unknown> | undefined;
}

export interface ProtectionDocRef {
  id: string;
  collection: string;
}

export interface ProtectionTransaction {
  get: (ref: ProtectionDocRef) => Promise<ProtectionDocSnapshot>;
  set: (ref: ProtectionDocRef, data: Record<string, unknown>) => void;
  delete: (ref: ProtectionDocRef) => void;
}

export interface ProtectionDbAdapter {
  kind: 'firestore' | 'test_adapter';
  doc: (collection: string, id: string) => ProtectionDocRef;
  runTransaction: <T>(fn: (tx: ProtectionTransaction) => Promise<T>) => Promise<T>;
  getDoc: (collection: string, id: string) => Promise<ProtectionDocSnapshot>;
  setDoc: (collection: string, id: string, data: Record<string, unknown>) => Promise<void>;
  deleteDoc: (collection: string, id: string) => Promise<void>;
  deleteExpired: (collection: string, nowMs: number, limit: number) => Promise<number>;
}

const gProt = globalThis as typeof globalThis & {
  __nexoProtMemLocks?: Map<string, { owner: string; expiresAtMs: number }>;
  __nexoProtMemIdemp?: Map<string, { payloadHash: string; status: string; expiresAtMs: number; result?: unknown }>;
  __nexoProtMemDedup?: Map<string, number>;
  __nexoProtMemRate?: Map<string, { count: number; resetAtMs: number }>;
  __nexoProtMemLeases?: Map<string, { holder: string; attempt: number; expiresAtMs: number }>;
  __nexoProtTestAdapter?: ProtectionDbAdapter | null;
};

const memLocks = gProt.__nexoProtMemLocks ?? new Map<string, { owner: string; expiresAtMs: number }>();
const memIdemp = gProt.__nexoProtMemIdemp ?? new Map<string, { payloadHash: string; status: string; expiresAtMs: number; result?: unknown }>();
const memDedup = gProt.__nexoProtMemDedup ?? new Map<string, number>();
const memRate = gProt.__nexoProtMemRate ?? new Map<string, { count: number; resetAtMs: number }>();
const memLeases = gProt.__nexoProtMemLeases ?? new Map<string, { holder: string; attempt: number; expiresAtMs: number }>();
gProt.__nexoProtMemLocks = memLocks;
gProt.__nexoProtMemIdemp = memIdemp;
gProt.__nexoProtMemDedup = memDedup;
gProt.__nexoProtMemRate = memRate;
gProt.__nexoProtMemLeases = memLeases;

export function setProtectionDbAdapterForTest(adapter: ProtectionDbAdapter | null): void {
  gProt.__nexoProtTestAdapter = adapter;
}

export function clearProtectionStateForTest(): void {
  memLocks.clear();
  memIdemp.clear();
  memDedup.clear();
  memRate.clear();
  memLeases.clear();
  gProt.__nexoProtTestAdapter = null;
}

export function hashProtectionKey(raw: string, prefix = 'k'): string {
  const digest = crypto.createHash('sha256').update(raw).digest('hex').slice(0, 32);
  return `${prefix}_${digest}`;
}

export function buildPartitionedKey(scope: string, identifier: string, windowBucket: number): string {
  return hashProtectionKey(`${scope}:${identifier}:${windowBucket}`, scope.slice(0, 6));
}

async function resolveDbAdapter(): Promise<ProtectionDbAdapter | null> {
  if (gProt.__nexoProtTestAdapter) return gProt.__nexoProtTestAdapter;
  try {
    const { getAdminDb } = await import('../lib/firebaseAdmin.js');
    const db = getAdminDb();
    if (!db) return null;
    return {
      kind: 'firestore',
      doc: (collection, id) => ({ collection, id }),
      runTransaction: async <T>(fn: (tx: ProtectionTransaction) => Promise<T>): Promise<T> => {
        return db.runTransaction(async (fsTx) => {
          const wrapped: ProtectionTransaction = {
            get: async (ref) => {
              const snap = await fsTx.get(db.collection(ref.collection).doc(ref.id));
              return { exists: snap.exists, data: () => snap.data() as Record<string, unknown> | undefined };
            },
            set: (ref, data) => {
              fsTx.set(db.collection(ref.collection).doc(ref.id), data);
            },
            delete: (ref) => {
              fsTx.delete(db.collection(ref.collection).doc(ref.id));
            },
          };
          return fn(wrapped);
        });
      },
      getDoc: async (collection, id) => {
        const snap = await db.collection(collection).doc(id).get();
        return { exists: snap.exists, data: () => snap.data() as Record<string, unknown> | undefined };
      },
      setDoc: async (collection, id, data) => {
        await db.collection(collection).doc(id).set(data);
      },
      deleteDoc: async (collection, id) => {
        await db.collection(collection).doc(id).delete();
      },
      deleteExpired: async (collection, nowMs, limit) => {
        const capped = Math.max(1, Math.min(200, Math.floor(limit)));
        const snap = await db
          .collection(collection)
          .where('expiresAtMs', '<=', nowMs)
          .limit(capped)
          .get();
        if (snap.empty) return 0;
        const batch = db.batch();
        for (const docSnap of snap.docs) {
          batch.delete(docSnap.ref);
        }
        await batch.commit();
        return snap.size;
      },
    };
  } catch {
    return null;
  }
}

export async function getActiveProtectionProvider(upstashConfigured: boolean): Promise<{
  provider: ProtectionProvider;
  firestoreAvailable: boolean;
  upstashConfigured: boolean;
  financialSafe: boolean;
  noteVi: string;
}> {
  if (upstashConfigured) {
    return {
      provider: 'upstash_redis',
      firestoreAvailable: (await resolveDbAdapter()) !== null,
      upstashConfigured: true,
      financialSafe: true,
      noteVi: 'Ưu tiên Upstash Redis cho rate limit; khóa giao dịch & idempotency vẫn dùng Firestore transaction.',
    };
  }
  const db = await resolveDbAdapter();
  if (db) {
    return {
      provider: 'firestore',
      firestoreAvailable: true,
      upstashConfigured: false,
      financialSafe: true,
      noteVi: 'Đang dùng Firestore Distributed Protection Engine (không phát sinh chi phí Upstash).',
    };
  }
  return {
    provider: 'in_memory_fallback',
    firestoreAvailable: false,
    upstashConfigured: false,
    financialSafe: false,
    noteVi: 'Fallback bộ nhớ tiến trình (chỉ phù hợp phát triển cục bộ hoặc tác vụ rủi ro thấp; KHÔNG dùng bảo đảm tài chính Production).',
  };
}

/**
 * Atomic, key-partitioned Firestore rate limiter with bounded transaction retries.
 */
export async function checkFirestoreRateLimit(options: {
  scope: string;
  identifier: string;
  maxRequests: number;
  windowMs: number;
  failClosedOnUnavailable?: boolean;
  maxRetries?: number;
}): Promise<{
  allowed: boolean;
  remaining: number;
  resetInSec: number;
  backend: 'firestore' | 'in_memory_fallback' | 'fail_closed';
  retries: number;
}> {
  const now = Date.now();
  const windowMs = Math.max(1_000, options.windowMs);
  const windowBucket = Math.floor(now / windowMs);
  const resetAtMs = (windowBucket + 1) * windowMs;
  const resetInSec = Math.max(1, Math.ceil((resetAtMs - now) / 1000));
  const docId = buildPartitionedKey(options.scope, options.identifier, windowBucket);

  const db = await resolveDbAdapter();
  if (!db) {
    if (options.failClosedOnUnavailable) {
      return {
        allowed: false,
        remaining: 0,
        resetInSec,
        backend: 'fail_closed',
        retries: 0,
      };
    }
    const existing = memRate.get(docId);
    if (!existing || existing.resetAtMs <= now) {
      memRate.set(docId, { count: 1, resetAtMs });
      return {
        allowed: 1 <= options.maxRequests,
        remaining: Math.max(0, options.maxRequests - 1),
        resetInSec,
        backend: 'in_memory_fallback',
        retries: 0,
      };
    }
    existing.count += 1;
    return {
      allowed: existing.count <= options.maxRequests,
      remaining: Math.max(0, options.maxRequests - existing.count),
      resetInSec,
      backend: 'in_memory_fallback',
      retries: 0,
    };
  }

  const maxRetries = Math.max(1, Math.min(5, options.maxRetries ?? DEFAULT_MAX_TX_RETRIES));
  const ref = db.doc(PROTECTION_COLLECTIONS.rateLimits, docId);

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const count = await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const currentCount = snap.exists && Number(snap.data()?.expiresAtMs || 0) > now
          ? Number(snap.data()?.count || 0)
          : 0;
        const nextCount = currentCount + 1;
        tx.set(ref, {
          scope: options.scope,
          count: nextCount,
          expiresAtMs: resetAtMs,
          updatedAtMs: now,
        });
        return nextCount;
      });
      return {
        allowed: count <= options.maxRequests,
        remaining: Math.max(0, options.maxRequests - count),
        resetInSec,
        backend: 'firestore',
        retries: attempt,
      };
    } catch {
      if (attempt === maxRetries - 1) {
        serverLogger.warn('firestore_rate_limit_contention_exhausted', {
          scope: options.scope,
          attempts: maxRetries,
        });
      }
    }
  }

  if (options.failClosedOnUnavailable) {
    return { allowed: false, remaining: 0, resetInSec, backend: 'fail_closed', retries: maxRetries };
  }

  const existing = memRate.get(docId);
  const nextCount = existing && existing.resetAtMs > now ? existing.count + 1 : 1;
  memRate.set(docId, { count: nextCount, resetAtMs });
  return {
    allowed: nextCount <= options.maxRequests,
    remaining: Math.max(0, options.maxRequests - nextCount),
    resetInSec,
    backend: 'in_memory_fallback',
    retries: maxRetries,
  };
}

/**
 * Atomic distributed lock with owner token and TTL.
 */
export async function acquireDistributedLock(
  lockKey: string,
  ownerToken: string,
  ttlMs = DEFAULT_LOCK_TTL_MS
): Promise<{
  acquired: boolean;
  backend: 'firestore' | 'in_memory_fallback';
  expiresAtMs: number;
}> {
  const now = Date.now();
  const expiresAtMs = now + Math.max(5_000, ttlMs);
  const docId = hashProtectionKey(lockKey, 'lock');
  const db = await resolveDbAdapter();

  if (db) {
    const ref = db.doc(PROTECTION_COLLECTIONS.locks, docId);
    try {
      const acquired = await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        if (snap.exists) {
          const data = snap.data() || {};
          const existingExp = Number(data.expiresAtMs || 0);
          const existingOwner = String(data.owner || '');
          if (existingExp > now && existingOwner !== ownerToken) {
            return false;
          }
        }
        tx.set(ref, {
          lockKey: lockKey.slice(0, 120),
          owner: ownerToken,
          acquiredAtMs: now,
          expiresAtMs,
        });
        return true;
      });
      return { acquired, backend: 'firestore', expiresAtMs };
    } catch {
      return { acquired: false, backend: 'firestore', expiresAtMs };
    }
  }

  const existing = memLocks.get(docId);
  if (existing && existing.expiresAtMs > now && existing.owner !== ownerToken) {
    return { acquired: false, backend: 'in_memory_fallback', expiresAtMs: existing.expiresAtMs };
  }
  memLocks.set(docId, { owner: ownerToken, expiresAtMs });
  return { acquired: true, backend: 'in_memory_fallback', expiresAtMs };
}

export async function releaseDistributedLock(lockKey: string, ownerToken: string): Promise<boolean> {
  const docId = hashProtectionKey(lockKey, 'lock');
  const db = await resolveDbAdapter();

  if (db) {
    const ref = db.doc(PROTECTION_COLLECTIONS.locks, docId);
    try {
      return await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists) return true;
        if (String(snap.data()?.owner || '') !== ownerToken) return false;
        tx.delete(ref);
        return true;
      });
    } catch {
      return false;
    }
  }

  const existing = memLocks.get(docId);
  if (!existing) return true;
  if (existing.owner !== ownerToken) return false;
  memLocks.delete(docId);
  return true;
}

/**
 * Job execution lease for long-running or retriable automation jobs.
 */
export async function acquireJobLease(
  jobKey: string,
  holderId: string,
  leaseMs = DEFAULT_LOCK_TTL_MS
): Promise<{
  acquired: boolean;
  attempt: number;
  expiresAtMs: number;
  backend: 'firestore' | 'in_memory_fallback';
}> {
  const now = Date.now();
  const expiresAtMs = now + Math.max(5_000, leaseMs);
  const docId = hashProtectionKey(jobKey, 'lease');
  const db = await resolveDbAdapter();

  if (db) {
    const ref = db.doc(PROTECTION_COLLECTIONS.leases, docId);
    try {
      const res = await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.exists ? snap.data() || {} : {};
        const exp = Number(data.expiresAtMs || 0);
        const holder = String(data.holder || '');
        if (snap.exists && exp > now && holder !== holderId) {
          return { acquired: false, attempt: Number(data.attempt || 1) };
        }
        const nextAttempt = holder === holderId ? Number(data.attempt || 1) : Number(data.attempt || 0) + 1;
        tx.set(ref, {
          jobKey: jobKey.slice(0, 120),
          holder: holderId,
          attempt: nextAttempt,
          startedAtMs: now,
          expiresAtMs,
        });
        return { acquired: true, attempt: nextAttempt };
      });
      return { ...res, expiresAtMs, backend: 'firestore' };
    } catch {
      return { acquired: false, attempt: 0, expiresAtMs, backend: 'firestore' };
    }
  }

  const existing = memLeases.get(docId);
  if (existing && existing.expiresAtMs > now && existing.holder !== holderId) {
    return { acquired: false, attempt: existing.attempt, expiresAtMs: existing.expiresAtMs, backend: 'in_memory_fallback' };
  }
  const attempt = existing?.holder === holderId ? existing.attempt : (existing?.attempt || 0) + 1;
  memLeases.set(docId, { holder: holderId, attempt, expiresAtMs });
  return { acquired: true, attempt, expiresAtMs, backend: 'in_memory_fallback' };
}

export async function releaseJobLease(jobKey: string, holderId: string): Promise<boolean> {
  const docId = hashProtectionKey(jobKey, 'lease');
  const db = await resolveDbAdapter();
  if (db) {
    const ref = db.doc(PROTECTION_COLLECTIONS.leases, docId);
    try {
      return await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists) return true;
        if (String(snap.data()?.holder || '') !== holderId) return false;
        tx.delete(ref);
        return true;
      });
    } catch {
      return false;
    }
  }
  const existing = memLeases.get(docId);
  if (!existing) return true;
  if (existing.holder !== holderId) return false;
  memLeases.delete(docId);
  return true;
}

/**
 * Persistent idempotency guard with payload hash verification.
 */
export async function claimIdempotencyKey(
  rawKey: string,
  payloadHash: string,
  ttlMs = DEFAULT_IDEMPOTENCY_TTL_MS
): Promise<{
  status: 'CLAIMED' | 'DUPLICATE_IN_PROGRESS' | 'DUPLICATE_COMPLETED' | 'CONFLICT_PAYLOAD_MISMATCH';
  backend: 'firestore' | 'in_memory_fallback';
  cachedResult?: unknown;
}> {
  const now = Date.now();
  const expiresAtMs = now + Math.max(60_000, ttlMs);
  const docId = hashProtectionKey(rawKey, 'idem');
  const db = await resolveDbAdapter();

  if (db) {
    const ref = db.doc(PROTECTION_COLLECTIONS.idempotency, docId);
    const out = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists) {
        const data = snap.data() || {};
        if (Number(data.expiresAtMs || 0) > now) {
          if (String(data.payloadHash || '') !== payloadHash) {
            return { status: 'CONFLICT_PAYLOAD_MISMATCH' as const };
          }
          if (data.status === 'COMPLETED') {
            return { status: 'DUPLICATE_COMPLETED' as const, cachedResult: data.result };
          }
          return { status: 'DUPLICATE_IN_PROGRESS' as const };
        }
      }
      tx.set(ref, {
        payloadHash,
        status: 'IN_PROGRESS',
        createdAtMs: now,
        expiresAtMs,
      });
      return { status: 'CLAIMED' as const };
    });
    return { ...out, backend: 'firestore' };
  }

  const existing = memIdemp.get(docId);
  if (existing && existing.expiresAtMs > now) {
    if (existing.payloadHash !== payloadHash) {
      return { status: 'CONFLICT_PAYLOAD_MISMATCH', backend: 'in_memory_fallback' };
    }
    return existing.status === 'COMPLETED'
      ? { status: 'DUPLICATE_COMPLETED', backend: 'in_memory_fallback', cachedResult: existing.result }
      : { status: 'DUPLICATE_IN_PROGRESS', backend: 'in_memory_fallback' };
  }
  memIdemp.set(docId, { payloadHash, status: 'IN_PROGRESS', expiresAtMs });
  return { status: 'CLAIMED', backend: 'in_memory_fallback' };
}

export async function completeIdempotencyKey(
  rawKey: string,
  result: unknown,
  ttlMs = DEFAULT_IDEMPOTENCY_TTL_MS
): Promise<void> {
  const now = Date.now();
  const expiresAtMs = now + Math.max(60_000, ttlMs);
  const docId = hashProtectionKey(rawKey, 'idem');
  const db = await resolveDbAdapter();
  if (db) {
    const snap = await db.getDoc(PROTECTION_COLLECTIONS.idempotency, docId);
    const payloadHash = snap.exists ? String(snap.data()?.payloadHash || '') : '';
    await db.setDoc(PROTECTION_COLLECTIONS.idempotency, docId, {
      payloadHash,
      status: 'COMPLETED',
      result,
      completedAtMs: now,
      expiresAtMs,
    });
    return;
  }
  const existing = memIdemp.get(docId);
  if (existing) {
    existing.status = 'COMPLETED';
    existing.result = result;
    existing.expiresAtMs = expiresAtMs;
  }
}

/**
 * Atomic transaction deduplication (e.g. webhook event IDs, payment order codes).
 */
export async function recordTransactionDedup(
  dedupKey: string,
  ttlMs = DEFAULT_DEDUP_TTL_MS
): Promise<{
  isDuplicate: boolean;
  backend: 'firestore' | 'in_memory_fallback';
}> {
  const now = Date.now();
  const expiresAtMs = now + Math.max(60_000, ttlMs);
  const docId = hashProtectionKey(dedupKey, 'ddp');
  const db = await resolveDbAdapter();

  if (db) {
    const ref = db.doc(PROTECTION_COLLECTIONS.dedup, docId);
    const isDuplicate = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists && Number(snap.data()?.expiresAtMs || 0) > now) {
        return true;
      }
      tx.set(ref, {
        createdAtMs: now,
        expiresAtMs,
      });
      return false;
    });
    return { isDuplicate, backend: 'firestore' };
  }

  const exp = memDedup.get(docId);
  if (exp && exp > now) {
    return { isDuplicate: true, backend: 'in_memory_fallback' };
  }
  memDedup.set(docId, expiresAtMs);
  return { isDuplicate: false, backend: 'in_memory_fallback' };
}

/**
 * Bounded concurrency runner for safe quota-friendly batch operations.
 */
export async function runWithConcurrencyLimit<T, R>(
  items: ReadonlyArray<T>,
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const limit = Math.max(1, Math.min(10, Math.floor(concurrency)));
  const results = new Array<R>(items.length);
  let cursor = 0;

  async function runLane(): Promise<void> {
    while (cursor < items.length) {
      const current = cursor++;
      results[current] = await worker(items[current], current);
    }
  }

  const lanes = Array.from({ length: Math.min(limit, items.length) }, () => runLane());
  await Promise.all(lanes);
  return results;
}

/**
 * Bounded TTL cleanup across all Firestore protection collections.
 * Designed for daily Vercel Hobby cron execution without runaway delete costs.
 */
export async function cleanupExpiredProtectionRecords(maxPerCollection = 50): Promise<{
  backend: 'firestore' | 'in_memory_fallback';
  deleted: Record<string, number>;
  totalDeleted: number;
}> {
  const now = Date.now();
  const db = await resolveDbAdapter();
  const deleted: Record<string, number> = {};

  if (db) {
    for (const [label, col] of Object.entries(PROTECTION_COLLECTIONS)) {
      try {
        deleted[label] = await db.deleteExpired(col, now, maxPerCollection);
      } catch {
        deleted[label] = 0;
      }
    }
    const totalDeleted = Object.values(deleted).reduce((a, b) => a + b, 0);
    return { backend: 'firestore', deleted, totalDeleted };
  }

  let rlDel = 0;
  for (const [k, v] of memRate.entries()) if (v.resetAtMs <= now) { memRate.delete(k); rlDel++; }
  let lkDel = 0;
  for (const [k, v] of memLocks.entries()) if (v.expiresAtMs <= now) { memLocks.delete(k); lkDel++; }
  let idDel = 0;
  for (const [k, v] of memIdemp.entries()) if (v.expiresAtMs <= now) { memIdemp.delete(k); idDel++; }
  let lsDel = 0;
  for (const [k, v] of memLeases.entries()) if (v.expiresAtMs <= now) { memLeases.delete(k); lsDel++; }
  let ddDel = 0;
  for (const [k, v] of memDedup.entries()) if (v <= now) { memDedup.delete(k); ddDel++; }

  deleted.rateLimits = rlDel;
  deleted.locks = lkDel;
  deleted.idempotency = idDel;
  deleted.leases = lsDel;
  deleted.dedup = ddDel;
  return {
    backend: 'in_memory_fallback',
    deleted,
    totalDeleted: rlDel + lkDel + idDel + lsDel + ddDel,
  };
}
