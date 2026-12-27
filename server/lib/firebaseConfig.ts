import fs from 'node:fs';
import path from 'node:path';

/**
 * Pure Node.js Firebase configuration & credential metadata parser.
 * ZERO external dependencies (no firebase-admin, no jwks-rsa, no jose).
 * Safe to import at the top level of /api/health and any cold-start path.
 */

export interface AppletConfigFile {
  projectId?: string;
  firestoreDatabaseId?: string;
}

export interface ParsedServiceAccount {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

export interface FirebaseAdminConfigStatus {
  projectId: string | null;
  databaseId: string;
  expectedDatabaseId: string;
  hasServiceAccountCredentials: boolean;
  credentialSource: 'service_account_json' | 'split_env_vars' | 'vercel_oidc' | 'none';
  canVerifyIdTokens: boolean;
  canAccessFirestoreServerSide: boolean;
  projectMismatchWarning: string | null;
  databaseMismatchWarning: string | null;
  invalidJsonWarning: string | null;
  invalidPrivateKeyWarning: string | null;
}

export const EXPECTED_NAMED_DATABASE_ID = 'ai-studio-nexoone-8bb0a5f8-bc10-4757-babf-f06e6b37df91';

function isPlaceholder(val: string | undefined): boolean {
  const s = (val || '').trim();
  if (!s) return true;
  const u = s.toUpperCase();
  return (
    u.startsWith('MY_') ||
    u === 'REPLACE_ME' ||
    u === 'CHANGEME' ||
    u === 'YOUR_KEY_HERE' ||
    u.includes('PLACEHOLDER')
  );
}

function isValidPemPrivateKey(key: string): boolean {
  const normalized = key.replace(/\\n/g, '\n').trim();
  return normalized.includes('BEGIN PRIVATE KEY') && normalized.includes('END PRIVATE KEY');
}

export function readAppletConfig(): AppletConfigFile {
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      return JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as AppletConfigFile;
    }
  } catch {
    // Ignore missing/unreadable config file in serverless environments
  }
  return {};
}

export function parseServiceAccountFromEnv(onInvalidJson?: () => void): {
  account: ParsedServiceAccount | null;
  source: 'service_account_json' | 'split_env_vars' | 'none';
  projectIdFromEnv: string | null;
  invalidJsonWarning: string | null;
  invalidPrivateKeyWarning: string | null;
} {
  let invalidJsonWarning: string | null = null;
  let invalidPrivateKeyWarning: string | null = null;
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

  if (rawJson && !isPlaceholder(rawJson)) {
    try {
      const parsed = JSON.parse(rawJson) as Record<string, unknown>;
      if (
        typeof parsed.project_id === 'string' &&
        typeof parsed.client_email === 'string' &&
        typeof parsed.private_key === 'string'
      ) {
        if (!isValidPemPrivateKey(parsed.private_key)) {
          invalidPrivateKeyWarning =
            'FIREBASE_SERVICE_ACCOUNT_JSON chứa private_key không đúng định dạng PEM.';
        } else {
          return {
            account: {
              projectId: parsed.project_id,
              clientEmail: parsed.client_email,
              privateKey: parsed.private_key.replace(/\\n/g, '\n'),
            },
            source: 'service_account_json',
            projectIdFromEnv: parsed.project_id,
            invalidJsonWarning: null,
            invalidPrivateKeyWarning: null,
          };
        }
      } else {
        invalidJsonWarning =
          'FIREBASE_SERVICE_ACCOUNT_JSON thiếu trường project_id, client_email hoặc private_key.';
      }
    } catch {
      invalidJsonWarning = 'FIREBASE_SERVICE_ACCOUNT_JSON không phải JSON hợp lệ.';
      onInvalidJson?.();
    }
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (!isPlaceholder(projectId) && !isPlaceholder(clientEmail) && !isPlaceholder(privateKey)) {
    if (!isValidPemPrivateKey(privateKey!)) {
      invalidPrivateKeyWarning =
        'FIREBASE_PRIVATE_KEY không đúng định dạng PEM (thiếu BEGIN/END PRIVATE KEY).';
    } else {
      return {
        account: {
          projectId: projectId!.trim(),
          clientEmail: clientEmail!.trim(),
          privateKey: privateKey!.replace(/\\n/g, '\n'),
        },
        source: 'split_env_vars',
        projectIdFromEnv: projectId!.trim(),
        invalidJsonWarning,
        invalidPrivateKeyWarning: null,
      };
    }
  }

  return {
    account: null,
    source: 'none',
    projectIdFromEnv: !isPlaceholder(projectId) ? projectId!.trim() : null,
    invalidJsonWarning,
    invalidPrivateKeyWarning,
  };
}

export const FIREBASE_OIDC_ENV_VARS = [
  'FIREBASE_AUTH_MODE', 'FIREBASE_PROJECT_ID', 'FIREBASE_DATABASE_ID',
  'GCP_PROJECT_NUMBER', 'GCP_SERVICE_ACCOUNT_EMAIL',
  'GCP_WORKLOAD_IDENTITY_POOL_ID', 'GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID',
] as const;

export function isFirebaseOidcRequested(): boolean {
  return process.env.FIREBASE_AUTH_MODE?.trim() === 'oidc';
}

/** Only accept explicit, project-matched production configuration. Never fall back to a key when OIDC is selected. */
export function getFirebaseOidcConfig() {
  if (!isFirebaseOidcRequested() || process.env.VERCEL_ENV !== 'production') return null;
  const projectId = process.env.FIREBASE_PROJECT_ID?.trim() ?? '';
  const databaseId = process.env.FIREBASE_DATABASE_ID?.trim() ?? '';
  const projectNumber = process.env.GCP_PROJECT_NUMBER?.trim() ?? '';
  const serviceAccount = process.env.GCP_SERVICE_ACCOUNT_EMAIL?.trim() ?? '';
  const poolId = process.env.GCP_WORKLOAD_IDENTITY_POOL_ID?.trim() ?? '';
  const providerId = process.env.GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID?.trim() ?? '';
  const applet = readAppletConfig();
  if (!projectId || projectId !== (applet.projectId || 'aqueous-zephyr-v4cnq') ||
      databaseId !== (applet.firestoreDatabaseId || EXPECTED_NAMED_DATABASE_ID) ||
      !/^\d+$/.test(projectNumber) ||
      !serviceAccount.endsWith('@' + projectId + '.iam.gserviceaccount.com') ||
      !/^[a-z][a-z0-9-]{3,31}$/.test(poolId) ||
      !/^[a-z][a-z0-9-]{3,31}$/.test(providerId) ||
      FIREBASE_OIDC_ENV_VARS.some(name => isPlaceholder(process.env[name]))) return null;
  return { projectId, databaseId, projectNumber, serviceAccount, poolId, providerId };
}

export function getFirebaseConfigStatus(onInvalidJson?: () => void): FirebaseAdminConfigStatus {
  const appletCfg = readAppletConfig();
  const oidcRequested = isFirebaseOidcRequested();
  const oidc = getFirebaseOidcConfig();
  const envCreds = oidcRequested
    ? { account: null, source: 'none' as const, projectIdFromEnv: process.env.FIREBASE_PROJECT_ID?.trim() || null, invalidJsonWarning: null, invalidPrivateKeyWarning: null }
    : parseServiceAccountFromEnv(onInvalidJson);
  const projectId = envCreds.projectIdFromEnv || appletCfg.projectId || null;
  const databaseId =
    (!isPlaceholder(process.env.FIREBASE_DATABASE_ID) ? process.env.FIREBASE_DATABASE_ID!.trim() : '') ||
    appletCfg.firestoreDatabaseId ||
    '(default)';

  const projectMismatchWarning =
    envCreds.projectIdFromEnv && appletCfg.projectId && envCreds.projectIdFromEnv !== appletCfg.projectId
      ? `FIREBASE_PROJECT_ID (${envCreds.projectIdFromEnv}) khác với firebase-applet-config.json (${appletCfg.projectId}).`
      : null;

  const expectedDatabaseId = appletCfg.firestoreDatabaseId || EXPECTED_NAMED_DATABASE_ID;
  const databaseMismatchWarning =
    !isPlaceholder(process.env.FIREBASE_DATABASE_ID) &&
    process.env.FIREBASE_DATABASE_ID!.trim() !== expectedDatabaseId
      ? `FIREBASE_DATABASE_ID (${process.env.FIREBASE_DATABASE_ID!.trim()}) khác với database chuẩn (${expectedDatabaseId}).`
      : null;

  return {
    projectId,
    databaseId,
    expectedDatabaseId,
    hasServiceAccountCredentials: Boolean(envCreds.account),
    credentialSource: oidc ? 'vercel_oidc' : envCreds.source,
    canVerifyIdTokens: Boolean(projectId),
    canAccessFirestoreServerSide: Boolean((oidc || envCreds.account) && projectId && !projectMismatchWarning && !databaseMismatchWarning),
    projectMismatchWarning,
    databaseMismatchWarning,
    invalidJsonWarning: envCreds.invalidJsonWarning,
    invalidPrivateKeyWarning: envCreds.invalidPrivateKeyWarning,
  };
}
