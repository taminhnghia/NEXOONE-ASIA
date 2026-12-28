import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getFirebaseConfigStatus, getFirebaseOidcConfig } from '../server/lib/firebaseConfig.js';
import { getServerIntegrationBooleans, getPublicRuntimeConfig } from '../server/envConfig.js';
import { classifyDbProbeError, dbProbeDiagnostic } from '../server/handlers/health.js';
import {
  createGaxCompatibleAuthClient,
  normalizeRequestHeadersForGax,
  runFirestoreRestReadProbe,
  runOidcFirestoreDiagnostics,
  type OidcConfig,
} from '../server/lib/firebaseOidc.js';

const MOCK_OIDC_CFG: OidcConfig = {
  projectId: 'aqueous-zephyr-v4cnq',
  databaseId: 'ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91',
  projectNumber: '1022263923076',
  serviceAccount: 'nexo-one-firestore-prod@aqueous-zephyr-v4cnq.iam.gserviceaccount.com',
  poolId: 'nexo-one-production',
  providerId: 'vercel-nexo-one',
};

function configureOidc() {
  const values = {
    FIREBASE_AUTH_MODE: 'oidc',
    VERCEL_ENV: 'production',
    FIREBASE_PROJECT_ID: MOCK_OIDC_CFG.projectId,
    FIREBASE_DATABASE_ID: MOCK_OIDC_CFG.databaseId,
    GCP_PROJECT_NUMBER: MOCK_OIDC_CFG.projectNumber,
    GCP_SERVICE_ACCOUNT_EMAIL: MOCK_OIDC_CFG.serviceAccount,
    GCP_WORKLOAD_IDENTITY_POOL_ID: MOCK_OIDC_CFG.poolId,
    GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID: MOCK_OIDC_CFG.providerId,
  };
  for (const [key, value] of Object.entries(values)) vi.stubEnv(key, value);
}

describe('Firebase keyless Production', () => {
  afterEach(() => vi.unstubAllEnvs());
  it('accepts explicit OIDC without a private key and reports configured, not verified', () => {
    configureOidc();
    vi.stubEnv('FIREBASE_SERVICE_ACCOUNT_JSON', '');
    expect(getFirebaseOidcConfig()?.databaseId).toMatch(/^ai-studio-nexoone-/);
    const status = getFirebaseConfigStatus();
    expect(status.credentialSource).toBe('vercel_oidc');
    expect(status.hasServiceAccountCredentials).toBe(false);
    expect(status.canAccessFirestoreServerSide).toBe(true);
    expect(getServerIntegrationBooleans().firebaseAdminConfigured).toBe(true);
  });
  it.each([
    ['VERCEL_ENV', 'preview'], ['FIREBASE_DATABASE_ID', '(default)'],
    ['FIREBASE_PROJECT_ID', 'other-project'], ['GCP_PROJECT_NUMBER', ''],
    ['GCP_SERVICE_ACCOUNT_EMAIL', 'svc@other-project.iam.gserviceaccount.com'],
    ['GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID', 'placeholder'],
  ])('fails closed when %s is invalid', (key, value) => {
    configureOidc();
    vi.stubEnv(key, value);
    expect(getFirebaseOidcConfig()).toBe(null);
    expect(getFirebaseConfigStatus().canAccessFirestoreServerSide).toBe(false);
    expect(getServerIntegrationBooleans().firebaseAdminConfigured).toBe(false);
  });
});

describe('OIDC runtime diagnosis', () => {
  it('reports HTTP 403 as permission denied instead of connection failed', () => {
    expect(classifyDbProbeError({ code: 403 })).toBe('PERMISSION_DENIED');
    expect(classifyDbProbeError({ response: { status: 401 } })).toBe('PERMISSION_DENIED');
  });
  it('logs only whitelisted stage and reason, not URLs or credentials', () => {
    expect(
      dbProbeDiagnostic({
        config: { url: 'https://iamcredentials.googleapis.com/v1/private' },
        response: { data: { error: { details: [{ reason: 'SERVICE_DISABLED' }] } } },
      }),
    ).toEqual({ stage: 'google_impersonation', reason: 'SERVICE_DISABLED' });
    expect(
      dbProbeDiagnostic({
        config: { url: 'https://example.com/private' },
        response: { data: { error: { details: [{ reason: 'sensitive-text' }] } } },
      }),
    ).toEqual({ stage: 'unknown', reason: 'UNCLASSIFIED' });
  });
});

describe('V6.3.2 root-cause fix — google-auth-library v10 Headers vs google-gax v4 spread', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('proves Fetch Headers spread is empty and normalizes Headers/entries/objects to plain objects', () => {
    const rawHeaders = new Headers({
      authorization: 'Bearer secret-access-token-xyz',
      'x-goog-user-project': MOCK_OIDC_CFG.projectId,
    });
    // Reproduce the exact google-gax@4.6.1 fallbackServiceStub.js bug:
    expect({ ...(rawHeaders as unknown as Record<string, string>) }).toEqual({});

    const normalized = normalizeRequestHeadersForGax(rawHeaders);
    expect(normalized).toEqual({
      Authorization: 'Bearer secret-access-token-xyz',
      'x-goog-user-project': MOCK_OIDC_CFG.projectId,
    });
    expect({ ...normalized }).toEqual({
      Authorization: 'Bearer secret-access-token-xyz',
      'x-goog-user-project': MOCK_OIDC_CFG.projectId,
    });

    const fromPlain = normalizeRequestHeadersForGax({ authorization: 'Bearer abc', 'x-custom': '1' });
    expect(fromPlain).toEqual({ Authorization: 'Bearer abc', 'x-custom': '1' });

    const fromEntries = normalizeRequestHeadersForGax({
      entries: () => [['authorization', 'Bearer tuple-tok']].values(),
    });
    expect(fromEntries).toEqual({ Authorization: 'Bearer tuple-tok' });
  });

  it('preserves Authorization across google-gax spread and falls back to getAccessToken when omitted', async () => {
    const compatFromHeaders = createGaxCompatibleAuthClient(
      {
        universeDomain: 'googleapis.com',
        getRequestHeaders: async () =>
          new Headers({
            authorization: 'Bearer ya29.test-token-123456789',
            'x-goog-user-project': MOCK_OIDC_CFG.projectId,
          }),
        getAccessToken: async () => ({ token: 'ya29.test-token-123456789' }),
      },
      MOCK_OIDC_CFG.projectId,
    );
    const spread: Record<string, string> = { ...(await compatFromHeaders.getRequestHeaders()), 'content-type': 'application/json' };
    expect(spread.Authorization).toBe('Bearer ya29.test-token-123456789');
    expect(spread['x-goog-user-project']).toBe(MOCK_OIDC_CFG.projectId);
    expect(await compatFromHeaders.getProjectId?.()).toBe(MOCK_OIDC_CFG.projectId);

    const compatFallback = createGaxCompatibleAuthClient(
      {
        getRequestHeaders: async () => new Headers(),
        getAccessToken: async () => ({ token: 'ya29.fallback-token-987654' }),
      },
      MOCK_OIDC_CFG.projectId,
    );
    const fallbackSpread = { ...(await compatFallback.getRequestHeaders()) };
    expect(fallbackSpread.Authorization).toBe('Bearer ya29.fallback-token-987654');

    const authorized = await compatFallback.authorizeRequest?.({ headers: new Headers({ 'x-extra': 'ok' }) });
    expect(authorized?.headers).toEqual({
      'x-extra': 'ok',
      Authorization: 'Bearer ya29.fallback-token-987654',
    });

    const compatEmpty = createGaxCompatibleAuthClient(
      {
        getRequestHeaders: async () => new Headers(),
        getAccessToken: async () => ({ token: null }),
      },
      MOCK_OIDC_CFG.projectId,
    );
    await expect(compatEmpty.getRequestHeaders()).rejects.toThrow('EMPTY_ACCESS_TOKEN');
  });

  it('proves real @google-cloud/firestore + google-gax REST drops Headers metadata without adapter and keeps it with adapter', async () => {
    const [{ Firestore }, { GoogleAuth }] = await Promise.all([
      import('@google-cloud/firestore'),
      import('google-auth-library'),
    ]);

    let capturedUserProject: string | null = null;
    let capturedUrl = '';
    const server = http.createServer((req, res) => {
      capturedUrl = req.url || '';
      capturedUserProject = (req.headers['x-goog-user-project'] as string) || null;
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify([{ readTime: new Date().toISOString() }]));
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    const port = typeof addr === 'object' && addr ? addr.port : 0;

    try {
      const inner = {
        universeDomain: 'googleapis.com',
        async getRequestHeaders() {
          return new Headers({
            authorization: 'Bearer ya29.local-integration-token',
            'x-goog-user-project': MOCK_OIDC_CFG.projectId,
          });
        },
        async getAccessToken() {
          return { token: 'ya29.local-integration-token' };
        },
      };

      const runWith = async (client: unknown) => {
        capturedUserProject = null;
        capturedUrl = '';
        const auth = new GoogleAuth({
          authClient: client as NonNullable<ConstructorParameters<typeof GoogleAuth>[0]>['authClient'],
          projectId: MOCK_OIDC_CFG.projectId,
        });
        const gaxAuth = Object.assign(Object.create(auth), {
          getClient: async () => client,
          getRequestHeaders: (url?: string) => (client as { getRequestHeaders(u?: string): Promise<unknown> }).getRequestHeaders(url),
          getAccessToken: () => (client as { getAccessToken(): Promise<unknown> }).getAccessToken(),
          getProjectId: async () => MOCK_OIDC_CFG.projectId,
        });
        const db = new Firestore({
          projectId: MOCK_OIDC_CFG.projectId,
          databaseId: MOCK_OIDC_CFG.databaseId,
          host: '127.0.0.1',
          port,
          ssl: false,
          auth: gaxAuth,
          preferRest: true,
        });
        await db.collection('_health_probe').limit(1).get();
        await db.terminate();
      };

      // Without plain-object compatibility wrapper, google-gax spreads Fetch Headers to {} and loses x-goog-user-project.
      await runWith(inner);
      expect(capturedUrl).toContain(`/databases/${MOCK_OIDC_CFG.databaseId}/documents:runQuery`);
      expect(capturedUserProject).toBe(null);

      // With plain_object_compat wrapper, google-gax preserves the auth headers cleanly.
      const compat = createGaxCompatibleAuthClient(inner, MOCK_OIDC_CFG.projectId);
      await runWith(compat);
      expect(capturedUrl).toContain(`/databases/${MOCK_OIDC_CFG.databaseId}/documents:runQuery`);
      expect(capturedUserProject).toBe(MOCK_OIDC_CFG.projectId);
    } finally {
      server.close();
    }
  });

  it('runFirestoreRestReadProbe targets the named database, sends Bearer token, and never leaks secrets or raw body', async () => {
    const secretToken = 'ya29.super-secret-rest-token-9999';
    const fetchMock = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => {
      expect(url).toBe(
        `https://firestore.googleapis.com/v1/projects/${MOCK_OIDC_CFG.projectId}/databases/${MOCK_OIDC_CFG.databaseId}/documents:runQuery`,
      );
      expect((init?.headers as Record<string, string>)?.Authorization).toBe(`Bearer ${secretToken}`);
      return new Response(JSON.stringify([{ readTime: '2026-12-28T00:00:00Z' }]), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    const okRes = await runFirestoreRestReadProbe(MOCK_OIDC_CFG, secretToken);
    expect(okRes.ok).toBe(true);
    expect(okRes.statusCode).toBe(200);
    expect(okRes.reason).toBe('OK');
    expect(JSON.stringify(okRes)).not.toContain(secretToken);

    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: {
            status: 'PERMISSION_DENIED',
            message: `Sensitive leak ${secretToken}`,
            details: [{ reason: 'IAM_PERMISSION_DENIED' }],
          },
        }),
        { status: 403 },
      ),
    );
    const deniedRes = await runFirestoreRestReadProbe(MOCK_OIDC_CFG, secretToken);
    expect(deniedRes.ok).toBe(false);
    expect(deniedRes.statusCode).toBe(403);
    expect(deniedRes.reason).toBe('IAM_PERMISSION_DENIED');
    expect(JSON.stringify(deniedRes)).not.toContain(secretToken);
    expect(JSON.stringify(deniedRes)).not.toContain('Sensitive leak');

    const emptyRes = await runFirestoreRestReadProbe(MOCK_OIDC_CFG, '');
    expect(emptyRes.ok).toBe(false);
    expect(emptyRes.reason).toBe('EMPTY_ACCESS_TOKEN');
  });

  it('runOidcFirestoreDiagnostics reports all 7 stages, cleans up test doc in finally, detects REST/SDK mismatch, and leaks zero tokens', async () => {
    const fakeOidcJwt = 'eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiJ2ZXJjZWwtcHJvZCJ9.secret-sig-value';
    const fakeAccessToken = 'ya29.super-secret-impersonated-token-123456';

    vi.doMock('@vercel/oidc', () => ({
      getVercelOidcToken: vi.fn().mockResolvedValue(fakeOidcJwt),
    }));
    vi.doMock('google-auth-library', async () => {
      const actual = await vi.importActual<typeof import('google-auth-library')>('google-auth-library');
      return {
        ...actual,
        ExternalAccountClient: {
          fromJSON: vi.fn(() => ({
            universeDomain: 'googleapis.com',
            getRequestHeaders: async () => new Headers({ authorization: `Bearer ${fakeAccessToken}` }),
            getAccessToken: async () => ({ token: fakeAccessToken }),
          })),
        },
      };
    });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify([{ readTime: '2026-12-28T00:00:00Z' }]), { status: 200 })),
    );

    let storedData: Record<string, unknown> | undefined;
    const deleteSpy = vi.fn().mockResolvedValue(undefined);
    const fakeDb = {
      collection: () => ({
        limit: () => ({ get: vi.fn().mockResolvedValue({ empty: true }) }),
        doc: () => ({
          set: vi.fn(async (data: Record<string, unknown>) => {
            storedData = data;
          }),
          get: vi.fn(async () => ({ exists: Boolean(storedData), data: () => storedData })),
          delete: deleteSpy,
        }),
      }),
    };

    const fullReport = await runOidcFirestoreDiagnostics(MOCK_OIDC_CFG, {
      sdkDb: fakeDb as unknown as NonNullable<Parameters<typeof runOidcFirestoreDiagnostics>[1]>['sdkDb'],
      includeWriteProbe: true,
    });
    expect(fullReport.ok).toBe(true);
    expect(fullReport.headerAdapter).toBe('plain_object_compat');
    expect(fullReport.restReadOk).toBe(true);
    expect(fullReport.sdkReadOk).toBe(true);
    expect(fullReport.writeOk).toBe(true);
    expect(fullReport.cleanupOk).toBe(true);
    expect(fullReport.mismatchDetected).toBe(false);
    expect(fullReport.stages.map((s) => s.stage)).toEqual([
      'vercel_oidc',
      'sts_token_exchange',
      'iam_impersonation',
      'access_token',
      'firestore_rest_read',
      'firestore_sdk_read',
      'firestore_sdk_write_cleanup',
    ]);
    expect(deleteSpy).toHaveBeenCalledTimes(1);
    const serialized = JSON.stringify(fullReport);
    expect(serialized).not.toContain(fakeOidcJwt);
    expect(serialized).not.toContain(fakeAccessToken);
    expect(serialized).not.toContain('secret-sig-value');

    // Verify mismatch detection when REST succeeds but SDK fails
    const failingSdkDb = {
      collection: () => ({
        limit: () => ({
          get: vi.fn().mockRejectedValue({ code: 7, message: 'PERMISSION_DENIED' }),
        }),
      }),
    };
    const mismatchReport = await runOidcFirestoreDiagnostics(MOCK_OIDC_CFG, {
      sdkDb: failingSdkDb as unknown as NonNullable<Parameters<typeof runOidcFirestoreDiagnostics>[1]>['sdkDb'],
    });
    expect(mismatchReport.ok).toBe(false);
    expect(mismatchReport.restReadOk).toBe(true);
    expect(mismatchReport.sdkReadOk).toBe(false);
    expect(mismatchReport.mismatchDetected).toBe(true);
    expect(mismatchReport.primaryFailureStage).toBe('firestore_sdk_read');
  });

  it('verifies installed SDK major versions and preserves V6.3.2 precommercial safety locks', () => {
    const readPkgVersion = (rel: string) =>
      (JSON.parse(fs.readFileSync(path.resolve(rel), 'utf8')) as { version: string }).version;

    expect(readPkgVersion('node_modules/google-auth-library/package.json')).toMatch(/^10\./);
    expect(readPkgVersion('node_modules/@google-cloud/firestore/package.json')).toMatch(/^7\./);
    expect(readPkgVersion('node_modules/google-gax/package.json')).toMatch(/^4\./);
    expect(readPkgVersion('node_modules/@vercel/oidc/package.json')).toMatch(/^6\./);

    expect(readPkgVersion('package.json')).toBe('6.3.2');
    const pub = getPublicRuntimeConfig();
    expect(pub.version).toBe('V6.3.2');
    expect(pub.businessMode).toBe('precommercial');
    expect(pub.allowSeoIndexing).toBe(false);
    expect(pub.paymentFeatureFlags.PAYMENT_ENABLED).toBe(false);
    expect(pub.paymentFeatureFlags.LIVE_PAYMENT_ENABLED).toBe(false);
    expect(pub.paymentFeatureFlags.PAYMENT_SANDBOX_ENABLED).toBe(false);
    expect(pub.paymentFeatureFlags.AUTO_REFUND_ENABLED).toBe(false);
    expect(pub.paymentFeatureFlags.REAL_PAYOUT_ENABLED).toBe(false);
    expect(pub.paymentFeatureFlags.AUTO_SETTLEMENT_ENABLED).toBe(false);
  });
});
