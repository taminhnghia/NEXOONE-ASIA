import type { Firestore as FirestoreType } from 'firebase-admin/firestore';
import type { getFirebaseOidcConfig } from './firebaseConfig.js';

/** Create the normal Firestore SDK with a refreshable Google Auth client.
 * Firebase Admin Auth continues to verify ID tokens with the project's public
 * JWKS; this identity deliberately has no access to shared Firebase Auth users.
 */
export async function createOidcFirestore(
  cfg: NonNullable<ReturnType<typeof getFirebaseOidcConfig>>,
): Promise<FirestoreType> {
  const [{ getVercelOidcToken }, { ExternalAccountClient, GoogleAuth }, { Firestore }] =
    await Promise.all([
      import('@vercel/oidc'),
      import('google-auth-library'),
      import('@google-cloud/firestore'),
    ]);
  const provider = `iam.googleapis.com/projects/${cfg.projectNumber}/locations/global/workloadIdentityPools/${cfg.poolId}/providers/${cfg.providerId}`;
  const authClient = ExternalAccountClient.fromJSON({
    type: 'external_account',
    audience: `//${provider}`,
    subject_token_type: 'urn:ietf:params:oauth:token-type:jwt',
    token_url: 'https://sts.googleapis.com/v1/token',
    service_account_impersonation_url:
      `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${cfg.serviceAccount}:generateAccessToken`,
    subject_token_supplier: {
      // Use Vercel's native team audience. GCP validates the issuer and exact
      // production-only subject; no additional Vercel token-exchange request.
      getSubjectToken: () => getVercelOidcToken(),
    },
  });
  if (!authClient) throw new Error('OIDC_CLIENT_NOT_CONFIGURED');
  const auth = new GoogleAuth({
    authClient,
    projectId: cfg.projectId,
    scopes: ['https://www.googleapis.com/auth/cloud-platform'],
  });
  return new Firestore({
    projectId: cfg.projectId,
    databaseId: cfg.databaseId,
    auth,
    preferRest: true,
  });
}
