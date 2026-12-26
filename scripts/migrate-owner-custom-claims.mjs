/**
 * NEXO ONE ASIA V6.1.0 — Safe Owner Custom-Claims Migration Script
 *
 * Usage (DRY RUN by default — zero production mutations):
 *   node scripts/migrate-owner-custom-claims.mjs --email=taminhnghia.com@gmail.com
 *   node scripts/migrate-owner-custom-claims.mjs --uid=<OWNER_UID> --dry-run
 *
 * Live apply (REQUIRES explicit double opt-in & FIREBASE_SERVICE_ACCOUNT_JSON):
 *   node scripts/migrate-owner-custom-claims.mjs --email=taminhnghia.com@gmail.com --apply --confirm-production
 *
 * Rollback guidance:
 *   - Immediately keep/restore LEGACY_EMAIL_SUPER_ADMIN_FALLBACK="true" on Vercel.
 *   - Or run with --revoke --confirm-production to remove claims added by this script.
 *
 * SECURITY: Never prints secrets, private keys, or raw service account JSON.
 */

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const argVal = (name) => {
  const prefix = `--${name}=`;
  const hit = args.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length).trim() : '';
};

const targetEmail = argVal('email').toLowerCase();
const targetUid = argVal('uid');
const applyMode = flag('apply');
const revokeMode = flag('revoke');
const confirmed = flag('confirm-production');
const isDryRun = !applyMode && !revokeMode || flag('dry-run') || !confirmed;

function fail(msg) {
  console.error(`[claims-migration] ERROR: ${msg}`);
  process.exit(1);
}

async function main() {
  if (!targetEmail && !targetUid) {
    fail('Provide --email=<owner-email> or --uid=<firebase-uid>.');
  }

  console.log('[claims-migration] Mode:', isDryRun ? 'DRY_RUN (safe, read-only)' : revokeMode ? 'LIVE_REVOKE' : 'LIVE_APPLY');
  console.log('[claims-migration] Target:', targetUid ? `uid=${targetUid}` : `email=${targetEmail}`);

  const jsonRaw = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
  if (!jsonRaw) {
    console.log('[claims-migration] FIREBASE_SERVICE_ACCOUNT_JSON is not set.');
    console.log('[claims-migration] Planned claims payload:', JSON.stringify({ super_admin: true, role: 'super_admin' }));
    console.log('[claims-migration] Result: DRY_RUN_PREVIEW_ONLY (no external call made).');
    return;
  }

  let serviceAccount;
  try {
    serviceAccount = JSON.parse(jsonRaw);
  } catch {
    fail('FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON.');
  }

  const { initializeApp, cert, getApps } = await import('firebase-admin/app');
  const { getAuth } = await import('firebase-admin/auth');

  if (getApps().length === 0) {
    initializeApp({ credential: cert(serviceAccount) });
  }
  const auth = getAuth();

  const user = targetUid
    ? await auth.getUser(targetUid)
    : await auth.getUserByEmail(targetEmail);

  const existingClaims = user.customClaims || {};
  const nextClaims = revokeMode
    ? Object.fromEntries(Object.entries(existingClaims).filter(([k]) => k !== 'super_admin' && k !== 'role'))
    : { ...existingClaims, super_admin: true, role: 'super_admin' };

  console.log('[claims-migration] Found user:', {
    uid: user.uid,
    emailVerified: user.emailVerified,
    hasSuperAdminClaim: existingClaims.super_admin === true || existingClaims.role === 'super_admin',
    existingClaimKeys: Object.keys(existingClaims),
    nextClaimKeys: Object.keys(nextClaims),
  });

  if (!user.emailVerified && !revokeMode) {
    fail('Refusing to grant super_admin claim to an unverified email account.');
  }

  if (isDryRun) {
    console.log('[claims-migration] DRY_RUN complete. No claims modified.');
    console.log('[claims-migration] To apply live, pass BOTH --apply AND --confirm-production.');
    return;
  }

  await auth.setCustomUserClaims(user.uid, nextClaims);
  console.log(`[claims-migration] SUCCESS: ${revokeMode ? 'Revoked' : 'Applied'} custom claims for uid=${user.uid}.`);
  console.log('[claims-migration] Next step: Owner must sign out and sign back in to refresh ID token, verify /admin/operations-center, THEN set LEGACY_EMAIL_SUPER_ADMIN_FALLBACK="false".');
}

main().catch((err) => {
  fail(err instanceof Error ? err.message : 'Unexpected failure');
});
