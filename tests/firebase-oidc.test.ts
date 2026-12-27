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
