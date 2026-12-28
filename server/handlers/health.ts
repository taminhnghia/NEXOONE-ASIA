import type { Request, Response } from 'express';
import { getPublicRuntimeConfig } from '../envConfig.js';
import { applyApiSecurityHeaders } from '../httpUtils.js';
import { getRequestId } from '../lib/errors.js';
import { getFirebaseConfigStatus } from '../lib/firebaseConfig.js';
import { serverLogger } from '../lib/logger.js';

export type DatabaseRuntimeState =
  | 'NOT_CONFIGURED'
  | 'CONFIGURED_NOT_VERIFIED'
  | 'READ_VERIFIED'
  | 'WRITE_VERIFIED'
  | 'PERMISSION_DENIED'
  | 'DATABASE_MISMATCH'
  | 'CONNECTION_FAILED'
  | 'TIMEOUT'
  | 'UNAVAILABLE';

export function classifyDbProbeError(err: unknown): Extract<
  DatabaseRuntimeState,
  'PERMISSION_DENIED' | 'TIMEOUT' | 'CONNECTION_FAILED' | 'UNAVAILABLE'
> {
  const fault = err as { code?: unknown; status?: unknown; response?: { status?: unknown } } | null;
  const code = String(fault?.response?.status ?? fault?.status ?? fault?.code ?? '');
  if (['7', '16', '401', '403', 'PERMISSION_DENIED', 'UNAUTHENTICATED'].includes(code)) return 'PERMISSION_DENIED';
  const msg = (err instanceof Error ? err.message : String(err)).toUpperCase();
  if (msg.includes('PERMISSION_DENIED') || msg.includes('UNAUTHENTICATED') || msg.includes('7 ')) {
    return 'PERMISSION_DENIED';
  }
  if (msg.includes('DEADLINE_EXCEEDED') || msg.includes('TIMEOUT') || msg.includes('ETIMEDOUT')) {
    return 'TIMEOUT';
  }
  if (msg.includes('UNAVAILABLE') || msg.includes('ECONNREFUSED') || msg.includes('ENOTFOUND')) {
    return 'UNAVAILABLE';
  }
  return 'CONNECTION_FAILED';
}

/** Only whitelisted diagnostics: never log raw authentication errors, URLs or tokens. */
export function dbProbeDiagnostic(err: unknown): { stage: string; reason: string } {
  const fault = err as { config?: { url?: unknown }; response?: { config?: { url?: unknown }; data?: unknown }; message?: unknown } | null;
  const url = String(fault?.config?.url ?? fault?.response?.config?.url ?? '');
  let host = '';
  try { host = new URL(url).hostname; } catch { /* SDK may omit request URL */ }
  const stage = host === 'sts.googleapis.com' ? 'google_sts'
    : host === 'iamcredentials.googleapis.com' ? 'google_impersonation'
    : host === 'firestore.googleapis.com' ? 'firestore'
    : ['api.vercel.com', 'oidc.vercel.com'].includes(host) ? 'vercel_identity'
    : 'unknown';
  const data = fault?.response?.data as { error?: { details?: Array<{ reason?: unknown }> } } | undefined;
  const reasons = Array.isArray(data?.error?.details) ? data.error.details.map(x => x.reason) : [];
  const allowed = ['SERVICE_DISABLED', 'IAM_PERMISSION_DENIED', 'ACCESS_TOKEN_SCOPE_INSUFFICIENT', 'CONSUMER_INVALID', 'ORG_RESTRICTION_VIOLATION', 'SECURITY_POLICY_VIOLATED'];
  const reason = allowed.find(x => reasons.includes(x)) ?? 'UNCLASSIFIED';
  return { stage, reason };
}

const DB_PROBE_TIMEOUT_MS = 2500;

/**
 * Independent health endpoint.
 * Basic GET /api/health has ZERO runtime imports of firebase-admin, jose, PayOS, or Resend.
 * Only GET /api/health?probe=db dynamically loads firebaseAdmin to execute a genuine read-only probe.
 */
export async function healthHandler(req: Request, res: Response): Promise<void> {
  applyApiSecurityHeaders(res);
  const requestId = getRequestId(req);
  res.setHeader('X-Request-Id', requestId);

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).json({ ok: false, error: 'Method not allowed', requestId });
    return;
  }

  const cfg = getPublicRuntimeConfig();
  const fbStatus = getFirebaseConfigStatus(() => {
    serverLogger.warn('health_invalid_firebase_json_env', { requestId });
  });

  let databaseState: DatabaseRuntimeState = (fbStatus.databaseMismatchWarning || fbStatus.projectMismatchWarning)
    ? 'DATABASE_MISMATCH'
    : fbStatus.canAccessFirestoreServerSide
      ? 'CONFIGURED_NOT_VERIFIED'
      : 'NOT_CONFIGURED';

  // Optional non-mutating live read probe when explicitly requested via ?probe=db.
  // Never writes commercial collections and never sets WRITE_VERIFIED.
  const shouldProbeDb = req.query?.probe === 'db';
  let probeDiagnostic: {
    stage: string;
    reason: string;
    authCompat: 'plain_object_compat' | 'default_sdk';
    restComparison?: 'ok' | 'permission_denied' | 'failed' | 'not_run';
  } | null = null;

  if (shouldProbeDb && fbStatus.canAccessFirestoreServerSide && !fbStatus.databaseMismatchWarning && !fbStatus.projectMismatchWarning) {
    const authCompat = fbStatus.credentialSource === 'vercel_oidc' ? 'plain_object_compat' : 'default_sdk';
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const { getAdminDbAsync } = await import('../lib/firebaseAdmin.js');
      const db = await getAdminDbAsync();
      if (!db) {
        databaseState = 'UNAVAILABLE';
        probeDiagnostic = {
          stage: 'firestore_init',
          reason: 'UNAVAILABLE',
          authCompat,
          restComparison: 'not_run',
        };
      } else {
        await Promise.race([
          db.collection('_health_probe').limit(1).get(),
          new Promise<never>((_, reject) => {
            timer = setTimeout(() => reject(new Error('TIMEOUT')), fbStatus.credentialSource === 'vercel_oidc' ? 5000 : DB_PROBE_TIMEOUT_MS);
          }),
        ]);
        databaseState = 'READ_VERIFIED';
        probeDiagnostic = {
          stage: 'firestore',
          reason: 'OK',
          authCompat,
          restComparison: 'not_run',
        };
      }
    } catch (err) {
      databaseState = classifyDbProbeError(err);
      const diag = dbProbeDiagnostic(err);
      let restComparison: 'ok' | 'permission_denied' | 'failed' | 'not_run' = 'not_run';

      if (fbStatus.credentialSource === 'vercel_oidc' && databaseState === 'PERMISSION_DENIED') {
        try {
          const { getFirebaseOidcConfig } = await import('../lib/firebaseConfig.js');
          const oidcCfg = getFirebaseOidcConfig();
          if (oidcCfg) {
            const { createRawOidcAuthClient, createGaxCompatibleAuthClient, runFirestoreRestReadProbe } = await import('../lib/firebaseOidc.js');
            const rawClient = await createRawOidcAuthClient(oidcCfg);
            const compatClient = createGaxCompatibleAuthClient(rawClient, oidcCfg.projectId);
            const headers = await compatClient.getRequestHeaders();
            const token = headers.Authorization?.startsWith('Bearer ')
              ? headers.Authorization.slice('Bearer '.length)
              : '';
            const rest = await runFirestoreRestReadProbe(oidcCfg, token, 3500);
            restComparison = rest.ok
              ? 'ok'
              : rest.statusCode === 401 || rest.statusCode === 403
                ? 'permission_denied'
                : 'failed';
          }
        } catch {
          restComparison = 'failed';
        }
      }

      probeDiagnostic = {
        stage: diag.stage,
        reason: diag.reason,
        authCompat,
        restComparison,
      };
      serverLogger.warn('health_db_probe_failed', {
        requestId,
        databaseState,
        code: (err as { code?: string })?.code || 'DB_PROBE_ERROR',
        ...diag,
        authCompat,
        restComparison,
      });
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  const readVerified = databaseState === 'READ_VERIFIED';
  const writeVerified = false;
  const readiness: 'ready' | 'degraded' =
    shouldProbeDb
      ? readVerified
        ? 'ready'
        : 'degraded'
      : fbStatus.canAccessFirestoreServerSide
        ? 'ready'
        : 'degraded';

  res.status(200).json({
    ok: true,
    status: 'healthy',
    liveness: 'healthy',
    readiness,
    service: 'NEXO ONE API',
    version: cfg.version,
    appEnv: cfg.appEnv,
    businessMode: cfg.businessMode,
    runtime: cfg.runtime,
    requestId,
    databaseState,
    databaseMeta: {
      projectId: fbStatus.projectId,
      databaseId: fbStatus.databaseId,
      expectedDatabaseId: fbStatus.expectedDatabaseId,
      credentialSource: fbStatus.credentialSource,
      authCompat: fbStatus.credentialSource === 'vercel_oidc' ? 'plain_object_compat' : 'default_sdk',
      canVerifyIdTokens: fbStatus.canVerifyIdTokens,
      canAccessFirestoreServerSide: fbStatus.canAccessFirestoreServerSide,
      readVerified,
      writeVerified,
      probeDiagnostic,
      projectMismatchWarning: fbStatus.projectMismatchWarning,
      databaseMismatchWarning: fbStatus.databaseMismatchWarning,
      invalidJsonWarning: fbStatus.invalidJsonWarning,
      invalidPrivateKeyWarning: fbStatus.invalidPrivateKeyWarning,
    },
    checks: {
      api: 'ok',
      domainLookup: 'live',
      firebaseClientConfig: cfg.integrations.firebaseClient,
      firebaseAdminServer: cfg.integrations.firebaseAdminServer,
      databaseState,
      facebookOauth: cfg.integrations.facebookOauth,
      geminiAi: cfg.integrations.geminiAi,
      sessionSigning: cfg.integrations.sessionSigning,
      emailProvider: cfg.integrations.emailProvider,
      paymentVnpay: cfg.integrations.vnpay,
      paymentPayos: cfg.integrations.payos,
      domainRegistrar: cfg.integrations.domainRegistrar,
      eInvoice: cfg.integrations.eInvoice,
      errorMonitoring: cfg.integrations.errorMonitoring,
      distributedRateLimit: cfg.integrations.distributedRateLimit,
    },
    timestamp: cfg.checkedAt,
  });
}
