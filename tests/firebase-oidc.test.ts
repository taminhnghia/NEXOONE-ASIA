import { afterEach, describe, expect, it, vi } from 'vitest';
import { getFirebaseConfigStatus, getFirebaseOidcConfig } from '../server/lib/firebaseConfig.js';
import { getServerIntegrationBooleans } from '../server/envConfig.js';

function configureOidc() {
  const values = {
    FIREBASE_AUTH_MODE: 'oidc', VERCEL_ENV: 'production',
    FIREBASE_PROJECT_ID: 'aqueous-zephyr-v4cnq',
    FIREBASE_DATABASE_ID: 'ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91',
    GCP_PROJECT_NUMBER: '1022263923076', GCP_SERVICE_ACCOUNT_EMAIL: 'nexo-one-firestore-prod@aqueous-zephyr-v4cnq.iam.gserviceaccount.com',
    GCP_WORKLOAD_IDENTITY_POOL_ID: 'nexo-one-production', GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID: 'vercel-nexo-one',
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

import { classifyDbProbeError, dbProbeDiagnostic } from '../server/handlers/health.js';

describe('OIDC runtime diagnosis', () => {
  it('reports HTTP 403 as permission denied instead of connection failed', () => {
    expect(classifyDbProbeError({code: 403})).toBe('PERMISSION_DENIED');
    expect(classifyDbProbeError({response: {status: 401}})).toBe('PERMISSION_DENIED');
  });
  it('logs only whitelisted stage and reason, not URLs or credentials', () => {
    expect(dbProbeDiagnostic({config: {url: 'https://iamcredentials.googleapis.com/v1/private'}, response: {data: {error: {details: [{reason: 'SERVICE_DISABLED'}]}}}})).toEqual({stage:'google_impersonation', reason:'SERVICE_DISABLED'});
    expect(dbProbeDiagnostic({config: {url: 'https://example.com/private'}, response: {data: {error: {details: [{reason: 'sensitive-text'}]}}}})).toEqual({stage:'unknown',reason:'UNCLASSIFIED'});
  });
});
