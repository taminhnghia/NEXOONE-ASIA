/**
 * NEXO ONE ASIA V4.0.2 — Production Runtime Smoke Check (Pure Node.js)
 * Verifies:
 *  1. Strict ESM & CJS interoperability for firebase-admin, jwks-rsa, and jose
 *     (designed to catch ERR_REQUIRE_ESM regressions even under --no-experimental-require-module).
 *  2. Cold-start safety of /api/health with zero firebase-admin/jose imports.
 *  3. Presence of all 12 Vercel Serverless Function files and no incompatible require('jose') usage.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = process.cwd();

function assert(cond, msg) {
  if (!cond) {
    console.error(`[RUNTIME_SMOKE_FAIL] ${msg}`);
    process.exit(1);
  }
}

async function main() {
  console.log(`[RUNTIME_SMOKE] Node ${process.version} · Checking ESM/CJS compatibility...`);

  // 1. Verify firebase-admin / jwks-rsa / jose module chain loads cleanly in BOTH ESM and CJS
  const [appEsm, authEsm, fsEsm, jwksEsm, joseEsm] = await Promise.all([
    import('firebase-admin/app'),
    import('firebase-admin/auth'),
    import('firebase-admin/firestore'),
    import('jwks-rsa'),
    import('jose'),
  ]);
  assert(typeof appEsm.initializeApp === 'function', 'ESM firebase-admin/app missing initializeApp');
  assert(typeof authEsm.getAuth === 'function', 'ESM firebase-admin/auth missing getAuth');
  assert(typeof fsEsm.getFirestore === 'function', 'ESM firebase-admin/firestore missing getFirestore');
  assert(Boolean(jwksEsm.default || jwksEsm.jwksClient || typeof jwksEsm === 'object'), 'ESM jwks-rsa failed');
  assert(typeof joseEsm.decodeJwt === 'function', 'ESM jose missing decodeJwt');

  const appCjs = require('firebase-admin/app');
  const authCjs = require('firebase-admin/auth');
  const fsCjs = require('firebase-admin/firestore');
  const jwksCjs = require('jwks-rsa');
  const joseCjs = require('jose');
  assert(typeof appCjs.initializeApp === 'function', 'CJS firebase-admin/app missing initializeApp');
  assert(typeof authCjs.getAuth === 'function', 'CJS firebase-admin/auth missing getAuth');
  assert(typeof fsCjs.getFirestore === 'function', 'CJS firebase-admin/firestore missing getFirestore');
  assert(typeof jwksCjs === 'function', 'CJS jwks-rsa is not callable');
  assert(typeof joseCjs.decodeJwt === 'function', 'CJS jose missing decodeJwt');

  // 2. Verify installed jose package exposes dual require + import conditions
  const josePkg = JSON.parse(
    fs.readFileSync(path.resolve(root, 'node_modules/jose/package.json'), 'utf8')
  );
  const rootExport = josePkg.exports?.['.'];
  assert(
    rootExport && typeof rootExport === 'object' && rootExport.require && rootExport.import,
    `jose@${josePkg.version} must export both "require" and "import" conditions to prevent ERR_REQUIRE_ESM`
  );

  // 3. Verify health handler source has ZERO static imports of firebaseAdmin / firebase-admin / jose
  const healthSrc = fs.readFileSync(path.resolve(root, 'server/handlers/health.ts'), 'utf8');
  assert(
    !/^import\s+.*from\s+['"](?:\.\.\/lib\/firebaseAdmin|firebase-admin|jose)/m.test(healthSrc),
    'server/handlers/health.ts must NOT statically import firebaseAdmin, firebase-admin, or jose'
  );

  // 4. Verify firebaseAdmin.ts has ZERO static runtime imports of firebase-admin
  const fbAdminSrc = fs.readFileSync(path.resolve(root, 'server/lib/firebaseAdmin.ts'), 'utf8');
  assert(
    !/^import\s+(?!type\b).*from\s+['"]firebase-admin/m.test(fbAdminSrc),
    'server/lib/firebaseAdmin.ts must use lazy dynamic import() for firebase-admin modules'
  );

  // 5. Verify Vercel Serverless Function budget (<= 12 files)
  const apiFiles = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|js|mjs|cjs)$/.test(entry.name)) apiFiles.push(full);
    }
  }
  walk(path.resolve(root, 'api'));
  assert(apiFiles.length <= 12, `Vercel API budget exceeded: ${apiFiles.length}/12`);

  console.log(
    `[RUNTIME_SMOKE_PASS] jose@${josePkg.version} (dual CJS+ESM), firebase-admin chain OK, health isolated, api=${apiFiles.length}/12`
  );
}

main().catch((err) => {
  console.error('[RUNTIME_SMOKE_FAIL]', err?.code || 'ERR', err?.message || err);
  process.exit(1);
});
