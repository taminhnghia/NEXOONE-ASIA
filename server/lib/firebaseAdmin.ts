import type { App } from 'firebase-admin/app';
import type { Auth } from 'firebase-admin/auth';
import type { Firestore } from 'firebase-admin/firestore';
import {
  getFirebaseConfigStatus,
  getFirebaseOidcConfig,
  isFirebaseOidcRequested,
  parseServiceAccountFromEnv,
  type FirebaseAdminConfigStatus,
} from './firebaseConfig.js';
import { serverLogger } from './logger.js';

export type { FirebaseAdminConfigStatus };

let cachedApp: App | null = null;
let cachedDb: Firestore | null = null;
let cachedAuth: Auth | null = null;
let initialized = false;
let initPromise: Promise<{ app: App | null; db: Firestore | null; auth: Auth | null }> | null = null;

export function getFirebaseAdminStatus(): FirebaseAdminConfigStatus {
  return getFirebaseConfigStatus(() => {
    serverLogger.warn('firebase_admin_invalid_json_env');
  });
}

async function performLazyInit(): Promise<{ app: App | null; db: Firestore | null; auth: Auth | null }> {
  if (initialized) {
    return { app: cachedApp, db: cachedDb, auth: cachedAuth };
  }

  const status = getFirebaseAdminStatus();
  const oidcMode = isFirebaseOidcRequested();
  const oidc = getFirebaseOidcConfig();
  const envCreds = oidcMode ? null : parseServiceAccountFromEnv();

  if (!status.projectId || (oidcMode && status.projectMismatchWarning)) {
    initialized = true;
    return { app: null, db: null, auth: null };
  }

  try {
    const appMod = await import('firebase-admin/app');
    const existing = appMod.getApps();
    if (existing.length > 0) {
      cachedApp = existing[0];
    } else if (envCreds?.account) {
      cachedApp = appMod.initializeApp({
        credential: appMod.cert(envCreds.account),
        projectId: status.projectId,
      });
    } else {
      // Allows ID token verification via Google public JWKS without granting Firestore IAM.
      cachedApp = appMod.initializeApp({
        projectId: status.projectId,
      });
    }

    try {
      const authMod = await import('firebase-admin/auth');
      cachedAuth = authMod.getAuth(cachedApp);
    } catch (authErr) {
      cachedAuth = null;
      serverLogger.error('firebase_admin_auth_module_load_failed', {
        code: (authErr as { code?: string })?.code || 'AUTH_LOAD_ERROR',
        message: authErr instanceof Error ? authErr.message : String(authErr),
      });
    }

    // Use a short-lived OIDC token supplier with google-gax plain-object header compat,
    // confined by IAM to the named Firestore database. Zero Firebase Auth IAM is granted.
    if (oidc && status.canAccessFirestoreServerSide) {
      try {
        const { createOidcFirestore } = await import('./firebaseOidc.js');
        cachedDb = await createOidcFirestore(oidc);
        serverLogger.info('firebase_oidc_firestore_initialized', {
          databaseId: status.databaseId,
          transport: 'rest',
          authCompat: 'plain_object_compat',
        });
      } catch (oidcErr) {
        cachedDb = null;
        // Never log STS or OIDC error bodies, which can contain authentication details.
        serverLogger.error('firebase_oidc_firestore_init_failed', {
          code: oidcErr instanceof Error && oidcErr.message === 'OIDC_CLIENT_NOT_CONFIGURED'
            ? 'OIDC_CLIENT_NOT_CONFIGURED'
            : 'OIDC_INIT_ERROR',
        });
      }
    } else if (envCreds?.account && status.canAccessFirestoreServerSide) {
      try {
        const fsMod = await import('firebase-admin/firestore');
        cachedDb =
          status.databaseId && status.databaseId !== '(default)'
            ? fsMod.getFirestore(cachedApp, status.databaseId)
            : fsMod.getFirestore(cachedApp);
        serverLogger.info('firebase_admin_initialized', {
          databaseId: status.databaseId,
          credentialSource: status.credentialSource,
        });
      } catch (dbErr) {
        cachedDb = null;
        serverLogger.error('firebase_admin_firestore_module_load_failed', {
          code: (dbErr as { code?: string })?.code || 'FIRESTORE_LOAD_ERROR',
          message: dbErr instanceof Error ? dbErr.message : String(dbErr),
        });
      }
    } else {
      cachedDb = null;
    }

    initialized = true;
  } catch (err) {
    serverLogger.error('firebase_admin_init_failed', {
      code: (err as { code?: string })?.code || 'INIT_ERROR',
      message: err instanceof Error ? err.message : String(err),
    });
    cachedApp = null;
    cachedDb = null;
    cachedAuth = null;
    initialized = true;
  }

  return { app: cachedApp, db: cachedDb, auth: cachedAuth };
}

export async function ensureFirebaseAdminInitialized(): Promise<{
  app: App | null;
  db: Firestore | null;
  auth: Auth | null;
}> {
  if (initialized) {
    return { app: cachedApp, db: cachedDb, auth: cachedAuth };
  }
  if (!initPromise) {
    initPromise = performLazyInit().finally(() => {
      initPromise = null;
    });
  }
  return initPromise;
}

export async function getAdminAppAsync(): Promise<App | null> {
  return (await ensureFirebaseAdminInitialized()).app;
}

export async function getAdminAuthAsync(): Promise<Auth | null> {
  return (await ensureFirebaseAdminInitialized()).auth;
}

export async function getAdminDbAsync(): Promise<Firestore | null> {
  return (await ensureFirebaseAdminInitialized()).db;
}

/**
 * Synchronous accessors return the initialized singleton handles (if loaded).
 * Prefer the async helpers on cold-start request paths.
 */
export function getAdminApp(): App | null {
  return cachedApp;
}

export function getAdminAuth(): Auth | null {
  return cachedAuth;
}

export function getAdminDb(): Firestore | null {
  return cachedDb;
}

export function isServerDbConfigured(): boolean {
  return cachedDb !== null || getFirebaseAdminStatus().canAccessFirestoreServerSide;
}

export function resetFirebaseAdminForTest(): void {
  cachedApp = null;
  cachedDb = null;
  cachedAuth = null;
  initialized = false;
  initPromise = null;
}
