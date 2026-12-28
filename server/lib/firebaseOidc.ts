import crypto from 'node:crypto';
import type { Firestore as FirestoreType } from 'firebase-admin/firestore';
import type { getFirebaseOidcConfig } from './firebaseConfig.js';

export type OidcConfig = NonNullable<ReturnType<typeof getFirebaseOidcConfig>>;

export type OidcDiagnosticStageKey =
  | 'vercel_oidc'
  | 'sts_token_exchange'
  | 'iam_impersonation'
  | 'access_token'
  | 'firestore_rest_read'
  | 'firestore_sdk_read'
  | 'firestore_sdk_write_cleanup';

export interface OidcStageResult {
  stage: OidcDiagnosticStageKey;
  ok: boolean;
  statusCode?: number;
  code?: string;
  reason?: string;
  durationMs: number;
  detail: string;
}

export interface OidcDiagnosticReport {
  ok: boolean;
  databaseId: string;
  projectId: string;
  credentialSource: 'vercel_oidc';
  headerAdapter: 'plain_object_compat';
  restReadOk: boolean;
  sdkReadOk: boolean;
  writeProbeAttempted: boolean;
  writeOk: boolean;
  cleanupOk: boolean;
  mismatchDetected: boolean;
  primaryFailureStage: OidcDiagnosticStageKey | null;
  stages: OidcStageResult[];
  checkedAt: string;
}

export interface GaxCompatAuthClientLike {
  universeDomain: string;
  getRequestHeaders(url?: string): Promise<Record<string, string>>;
  getAccessToken(): Promise<{ token?: string | null; res?: unknown }>;
  getProjectId?(): Promise<string>;
  authorizeRequest?(opts?: { url?: string; headers?: unknown }): Promise<{ url?: string; headers: Record<string, string> }>;
  request?<T = unknown>(opts: unknown): Promise<T>;
}

const CLOUD_PLATFORM_SCOPE = 'https://www.googleapis.com/auth/cloud-platform';

const ALLOWED_DIAGNOSTIC_REASONS = [
  'SERVICE_DISABLED',
  'IAM_PERMISSION_DENIED',
  'ACCESS_TOKEN_SCOPE_INSUFFICIENT',
  'CONSUMER_INVALID',
  'ORG_RESTRICTION_VIOLATION',
  'SECURITY_POLICY_VIOLATED',
  'INVALID_GRANT',
  'INVALID_TARGET',
  'PERMISSION_DENIED',
  'UNAUTHENTICATED',
  'MISSING_AUTHORIZATION_HEADER',
  'EMPTY_ACCESS_TOKEN',
  'OIDC_TOKEN_MISSING',
  'CLEANUP_FAILED',
  'READBACK_MISMATCH',
  'TIMEOUT',
] as const;

function sanitizeReason(raw: unknown): string {
  const s = String(raw ?? '').toUpperCase();
  for (const allowed of ALLOWED_DIAGNOSTIC_REASONS) {
    if (s === allowed || s.includes(allowed)) return allowed;
  }
  return 'UNCLASSIFIED';
}

function classifyHttpOrGrpcCode(err: unknown): { statusCode?: number; code: string } {
  const fault = err as {
    code?: unknown;
    status?: unknown;
    response?: { status?: unknown };
  } | null;
  const rawStatus = fault?.response?.status ?? fault?.status;
  const statusCode =
    typeof rawStatus === 'number' && Number.isFinite(rawStatus)
      ? rawStatus
      : undefined;
  const rawCode = fault?.code;
  const code =
    typeof rawCode === 'number' || (typeof rawCode === 'string' && /^[A-Z0-9_]{1,40}$/.test(rawCode))
      ? String(rawCode)
      : statusCode
        ? String(statusCode)
        : 'UNKNOWN';
  return { statusCode, code };
}

function extractApiReason(err: unknown): string {
  const fault = err as {
    response?: { data?: { error?: { details?: Array<{ reason?: unknown }>; status?: unknown; message?: unknown } } };
    message?: unknown;
  } | null;
  const details = fault?.response?.data?.error?.details;
  if (Array.isArray(details)) {
    for (const d of details) {
      const r = sanitizeReason(d?.reason);
      if (r !== 'UNCLASSIFIED') return r;
    }
  }
  const statusReason = sanitizeReason(fault?.response?.data?.error?.status);
  if (statusReason !== 'UNCLASSIFIED') return statusReason;
  return sanitizeReason(err instanceof Error ? err.message : fault?.message);
}

/**
 * Converts google-auth-library v10 Web Fetch `Headers` instances (as well as v9 plain objects
 * or entry tuples) into a plain enumerable `Record<string, string>` object.
 *
 * ROOT CAUSE FIX (V6.3.1):
 * `@google-cloud/firestore@7.11.6` uses `google-gax@4.6.1` whose REST stub
 * (`fallbackServiceStub.js`) executes `headers: { ...authHeader, ...headers }`.
 * In `google-auth-library@10.x`, `getRequestHeaders()` returns a Fetch `Headers` instance,
 * which has NO own enumerable properties, so `{ ...new Headers(...) }` evaluates to `{}`
 * and silently strips the `Authorization: Bearer <token>` header from every Firestore call.
 */
export function normalizeRequestHeadersForGax(rawHeaders: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!rawHeaders) return out;

  const setHeader = (key: string, value: string) => {
    const cleanKey = key.trim();
    if (!cleanKey || typeof value !== 'string') return;
    if (cleanKey.toLowerCase() === 'authorization') {
      out.Authorization = value;
    } else {
      out[cleanKey] = value;
    }
  };

  if (typeof Headers !== 'undefined' && rawHeaders instanceof Headers) {
    rawHeaders.forEach((value, key) => setHeader(key, value));
    return out;
  }

  if (typeof (rawHeaders as { entries?: unknown }).entries === 'function') {
    for (const entry of (rawHeaders as { entries: () => Iterable<[string, string]> }).entries()) {
      if (Array.isArray(entry) && entry.length >= 2) {
        setHeader(String(entry[0]), String(entry[1]));
      }
    }
    return out;
  }

  if (typeof rawHeaders === 'object') {
    for (const [k, v] of Object.entries(rawHeaders as Record<string, unknown>)) {
      if (typeof v === 'string') {
        setHeader(k, v);
      }
    }
  }

  return out;
}

/**
 * Wraps a google-auth-library v10 ExternalAccountClient (or compatible AuthClient) so
 * google-gax@4.6.1 REST (`preferRest: true`) always receives a plain enumerable header object
 * containing `Authorization: Bearer <token>`.
 */
export function createGaxCompatibleAuthClient(
  innerClient: {
    universeDomain?: string;
    getRequestHeaders(url?: string): Promise<unknown>;
    getAccessToken(): Promise<{ token?: string | null; res?: unknown }>;
    request?: unknown;
  },
  projectId: string,
): GaxCompatAuthClientLike {
  const compatClient: GaxCompatAuthClientLike = {
    get universeDomain() {
      return innerClient.universeDomain || 'googleapis.com';
    },
    async getRequestHeaders(url?: string): Promise<Record<string, string>> {
      const raw = await innerClient.getRequestHeaders(url);
      const normalized = normalizeRequestHeadersForGax(raw);
      if (!normalized.Authorization) {
        // Double-check directly via getAccessToken in case a custom client omitted Authorization.
        const tokenResp = await innerClient.getAccessToken();
        if (!tokenResp?.token) {
          throw new Error('EMPTY_ACCESS_TOKEN');
        }
        normalized.Authorization = `Bearer ${tokenResp.token}`;
      }
      return normalized;
    },
    getAccessToken() {
      return innerClient.getAccessToken();
    },
    async getProjectId() {
      return projectId;
    },
    async authorizeRequest(opts = {}) {
      const headers = await compatClient.getRequestHeaders(opts.url);
      return {
        ...opts,
        headers: {
          ...normalizeRequestHeadersForGax(opts.headers),
          ...headers,
        },
      };
    },
  };

  if (typeof innerClient.request === 'function') {
    const boundRequest = innerClient.request.bind(innerClient) as <T = unknown>(opts: unknown) => Promise<T>;
    compatClient.request = <T = unknown>(opts: unknown): Promise<T> => boundRequest<T>(opts);
  }

  return compatClient;
}

export async function createRawOidcAuthClient(cfg: OidcConfig) {
  const [{ getVercelOidcToken }, { ExternalAccountClient }] = await Promise.all([
    import('@vercel/oidc'),
    import('google-auth-library'),
  ]);

  const provider = `iam.googleapis.com/projects/${cfg.projectNumber}/locations/global/workloadIdentityPools/${cfg.poolId}/providers/${cfg.providerId}`;
  const authClient = ExternalAccountClient.fromJSON({
    type: 'external_account',
    audience: `//${provider}`,
    subject_token_type: 'urn:ietf:params:oauth:token-type:jwt',
    token_url: 'https://sts.googleapis.com/v1/token',
    scopes: [CLOUD_PLATFORM_SCOPE],
    service_account_impersonation_url:
      `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${cfg.serviceAccount}:generateAccessToken`,
    subject_token_supplier: {
      // Use Vercel's native team audience. GCP validates issuer and exact production subject.
      getSubjectToken: () => getVercelOidcToken(),
    },
  });
  if (!authClient) {
    throw new Error('OIDC_CLIENT_NOT_CONFIGURED');
  }
  return authClient;
}

/**
 * Creates a Firestore SDK handle authenticated via a plain-object header wrapper
 * compatible with `google-gax@4.6.1` REST transport and `google-auth-library@10.x`.
 * Firebase Admin Auth continues verifying ID tokens with public JWKS (zero Auth IAM granted).
 */
export async function createOidcFirestore(cfg: OidcConfig): Promise<FirestoreType> {
  const [{ GoogleAuth }, { Firestore }, rawAuthClient] = await Promise.all([
    import('google-auth-library'),
    import('@google-cloud/firestore'),
    createRawOidcAuthClient(cfg),
  ]);

  const compatAuthClient = createGaxCompatibleAuthClient(rawAuthClient, cfg.projectId);
  const auth = new GoogleAuth({
    authClient: compatAuthClient as unknown as NonNullable<ConstructorParameters<typeof GoogleAuth>[0]>['authClient'],
    projectId: cfg.projectId,
    scopes: [CLOUD_PLATFORM_SCOPE],
  });

  // Ensure getClient() always hands google-gax the plain-object header wrapper.
  const gaxAuth = Object.assign(Object.create(auth), {
    getClient: async () => compatAuthClient,
    getRequestHeaders: (url?: string) => compatAuthClient.getRequestHeaders(url),
    getAccessToken: () => compatAuthClient.getAccessToken(),
    getProjectId: async () => cfg.projectId,
  });

  return new Firestore({
    projectId: cfg.projectId,
    databaseId: cfg.databaseId,
    auth: gaxAuth,
    preferRest: true,
  });
}

/**
 * Direct Firestore v1 REST read-only probe used to cross-check IAM & token health
 * independently from `@google-cloud/firestore` / `google-gax`.
 * Never logs or returns access tokens or document contents.
 */
export async function runFirestoreRestReadProbe(
  cfg: Pick<OidcConfig, 'projectId' | 'databaseId'>,
  accessToken: string,
  timeoutMs = 5000,
): Promise<{
  ok: boolean;
  statusCode: number;
  reason: string;
  durationMs: number;
}> {
  const start = Date.now();
  if (!accessToken || !accessToken.trim()) {
    return {
      ok: false,
      statusCode: 0,
      reason: 'EMPTY_ACCESS_TOKEN',
      durationMs: Date.now() - start,
    };
  }

  const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/${encodeURIComponent(cfg.databaseId)}/documents:runQuery`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: '_health_probe' }],
          limit: 1,
        },
      }),
      signal: controller.signal,
    });

    if (resp.ok) {
      return {
        ok: true,
        statusCode: resp.status,
        reason: 'OK',
        durationMs: Date.now() - start,
      };
    }

    let reason = resp.status === 401 ? 'UNAUTHENTICATED' : resp.status === 403 ? 'PERMISSION_DENIED' : 'UNCLASSIFIED';
    try {
      const json = (await resp.json()) as {
        error?: { status?: unknown; details?: Array<{ reason?: unknown }> };
      };
      const detailReasons = Array.isArray(json?.error?.details)
        ? json.error.details.map((d) => sanitizeReason(d?.reason)).filter((r) => r !== 'UNCLASSIFIED')
        : [];
      if (detailReasons.length > 0) {
        reason = detailReasons[0];
      } else {
        const sr = sanitizeReason(json?.error?.status);
        if (sr !== 'UNCLASSIFIED') reason = sr;
      }
    } catch {
      // Ignore unparseable error bodies — never echo raw response text.
    }

    return {
      ok: false,
      statusCode: resp.status,
      reason,
      durationMs: Date.now() - start,
    };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      statusCode: 0,
      reason: isAbort ? 'TIMEOUT' : 'UNCLASSIFIED',
      durationMs: Date.now() - start,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Executes separate, secret-free diagnostic probes for:
 * 1) Vercel OIDC JWT acquisition
 * 2) Google STS token exchange + IAM impersonation + OAuth Access Token
 * 3) Direct Firestore v1 REST read probe
 * 4) Firestore SDK read probe (using the exact production auth wrapper)
 * 5) Optional safe Firestore SDK write + read-back + delete cleanup in `_health_probe`
 */
export async function runOidcFirestoreDiagnostics(
  cfg: OidcConfig,
  options: {
    sdkDb?: FirestoreType | null;
    includeWriteProbe?: boolean;
    timeoutMs?: number;
  } = {},
): Promise<OidcDiagnosticReport> {
  const checkedAt = new Date().toISOString();
  const timeoutMs = options.timeoutMs ?? 5000;
  const stages: OidcStageResult[] = [];
  let accessToken = '';
  let restReadOk = false;
  let sdkReadOk = false;
  let writeOk = false;
  let cleanupOk = false;
  const writeProbeAttempted = Boolean(options.includeWriteProbe);

  // Stage 1: Vercel OIDC subject token acquisition (metadata only — never log or return token)
  {
    const start = Date.now();
    try {
      const { getVercelOidcToken } = await import('@vercel/oidc');
      const token = await getVercelOidcToken();
      if (!token || typeof token !== 'string' || token.split('.').length < 2) {
        stages.push({
          stage: 'vercel_oidc',
          ok: false,
          reason: 'OIDC_TOKEN_MISSING',
          durationMs: Date.now() - start,
          detail: 'Không nhận được Vercel OIDC JWT hợp lệ.',
        });
      } else {
        stages.push({
          stage: 'vercel_oidc',
          ok: true,
          durationMs: Date.now() - start,
          detail: 'Đã nhận Vercel OIDC JWT (đã ẩn giá trị token).',
        });
      }
    } catch (err) {
      const { statusCode, code } = classifyHttpOrGrpcCode(err);
      stages.push({
        stage: 'vercel_oidc',
        ok: false,
        statusCode,
        code,
        reason: 'OIDC_TOKEN_MISSING',
        durationMs: Date.now() - start,
        detail: 'Lỗi lấy Vercel OIDC token trong runtime hiện tại.',
      });
    }
  }

  // Stage 2 & 3 & 4: STS token exchange, IAM impersonation, Access Token & compat header check
  const oidcStageOk = stages[0]?.ok === true;
  if (oidcStageOk) {
    const start = Date.now();
    try {
      const rawClient = await createRawOidcAuthClient(cfg);
      const compatClient = createGaxCompatibleAuthClient(rawClient, cfg.projectId);
      const headers = await compatClient.getRequestHeaders();
      const spreadHeaders = { ...headers };
      const authHeader = spreadHeaders.Authorization || '';
      const hasBearer = authHeader.startsWith('Bearer ') && authHeader.length > 16;

      if (!hasBearer) {
        stages.push({
          stage: 'access_token',
          ok: false,
          reason: 'MISSING_AUTHORIZATION_HEADER',
          durationMs: Date.now() - start,
          detail: 'Không tạo được header Authorization sau bước chuẩn hóa google-gax.',
        });
      } else {
        accessToken = authHeader.slice('Bearer '.length);
        stages.push({
          stage: 'sts_token_exchange',
          ok: true,
          durationMs: Date.now() - start,
          detail: 'Trao đổi STS thành công (đã ẩn token).',
        });
        stages.push({
          stage: 'iam_impersonation',
          ok: true,
          durationMs: 0,
          detail: `Impersonation thành công cho Service Account (${cfg.serviceAccount}).`,
        });
        stages.push({
          stage: 'access_token',
          ok: true,
          durationMs: 0,
          detail: 'Access token sẵn sàng và giữ nguyên Authorization sau spread cho google-gax.',
        });
      }
    } catch (err) {
      const fault = err as { config?: { url?: unknown }; response?: { config?: { url?: unknown } } } | null;
      const url = String(fault?.config?.url ?? fault?.response?.config?.url ?? '');
      let failedStage: OidcDiagnosticStageKey = 'sts_token_exchange';
      if (url.includes('iamcredentials.googleapis.com')) {
        failedStage = 'iam_impersonation';
      } else if (err instanceof Error && err.message === 'EMPTY_ACCESS_TOKEN') {
        failedStage = 'access_token';
      }
      const { statusCode, code } = classifyHttpOrGrpcCode(err);
      const reason = extractApiReason(err);
      stages.push({
        stage: failedStage,
        ok: false,
        statusCode,
        code,
        reason,
        durationMs: Date.now() - start,
        detail:
          failedStage === 'iam_impersonation'
            ? 'IAM Credentials impersonation bị từ chối hoặc API chưa sẵn sàng.'
            : failedStage === 'access_token'
              ? 'Không nhận được OAuth Access Token sau impersonation.'
              : 'Google STS token exchange thất bại.',
      });
    }
  }

  // Stage 5: Direct Firestore v1 REST read probe
  if (accessToken) {
    const rest = await runFirestoreRestReadProbe(cfg, accessToken, timeoutMs);
    restReadOk = rest.ok;
    stages.push({
      stage: 'firestore_rest_read',
      ok: rest.ok,
      statusCode: rest.statusCode || undefined,
      reason: rest.reason,
      durationMs: rest.durationMs,
      detail: rest.ok
        ? `REST runQuery thành công trên database ${cfg.databaseId}.`
        : `REST runQuery thất bại (${rest.statusCode || 'NO_HTTP'} · ${rest.reason}).`,
    });
  }

  // Stage 6: Firestore SDK read probe (exact production SDK + auth adapter)
  if (options.sdkDb && (accessToken || oidcStageOk)) {
    const start = Date.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        options.sdkDb.collection('_health_probe').limit(1).get(),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('TIMEOUT')), timeoutMs);
        }),
      ]);
      sdkReadOk = true;
      stages.push({
        stage: 'firestore_sdk_read',
        ok: true,
        durationMs: Date.now() - start,
        detail: `Firestore SDK đọc thành công database ${cfg.databaseId}.`,
      });
    } catch (err) {
      const { statusCode, code } = classifyHttpOrGrpcCode(err);
      const reason = extractApiReason(err);
      stages.push({
        stage: 'firestore_sdk_read',
        ok: false,
        statusCode,
        code,
        reason,
        durationMs: Date.now() - start,
        detail: `Firestore SDK đọc thất bại (${code} · ${reason}).`,
      });
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  // Stage 7: Optional safe write + read-back + delete cleanup in `_health_probe`
  if (writeProbeAttempted && options.sdkDb && sdkReadOk) {
    const start = Date.now();
    const docId = `v631_probe_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const ref = options.sdkDb.collection('_health_probe').doc(docId);
    let created = false;
    let writeFailureReason = '';
    try {
      const marker = `probe_${crypto.randomBytes(6).toString('hex')}`;
      await ref.set({
        kind: 'health_probe',
        version: 'V6.3.1',
        marker,
        createdAt: new Date().toISOString(),
      });
      created = true;
      const snap = await ref.get();
      if (!snap.exists || snap.data()?.marker !== marker) {
        writeFailureReason = 'READBACK_MISMATCH';
      } else {
        writeOk = true;
      }
    } catch (err) {
      writeFailureReason = extractApiReason(err);
    } finally {
      if (created) {
        try {
          await ref.delete();
          cleanupOk = true;
        } catch {
          cleanupOk = false;
        }
      }
    }

    const stageOk = writeOk && cleanupOk;
    stages.push({
      stage: 'firestore_sdk_write_cleanup',
      ok: stageOk,
      reason: stageOk
        ? 'OK'
        : !writeOk
          ? writeFailureReason || 'UNCLASSIFIED'
          : 'CLEANUP_FAILED',
      durationMs: Date.now() - start,
      detail: stageOk
        ? 'Đã ghi, đọc lại và dọn sạch document thử nghiệm trong _health_probe.'
        : !writeOk
          ? `Ghi thử nghiệm thất bại (${writeFailureReason || 'UNCLASSIFIED'}).`
          : 'Đã ghi thành công nhưng xóa dọn document thử nghiệm thất bại.',
    });
  }

  const primaryFailure = stages.find((s) => !s.ok)?.stage ?? null;
  const overallOk =
    restReadOk &&
    sdkReadOk &&
    (!writeProbeAttempted || (writeOk && cleanupOk));

  return {
    ok: overallOk,
    databaseId: cfg.databaseId,
    projectId: cfg.projectId,
    credentialSource: 'vercel_oidc',
    headerAdapter: 'plain_object_compat',
    restReadOk,
    sdkReadOk,
    writeProbeAttempted,
    writeOk,
    cleanupOk,
    mismatchDetected: restReadOk !== sdkReadOk,
    primaryFailureStage: primaryFailure,
    stages,
    checkedAt,
  };
}
