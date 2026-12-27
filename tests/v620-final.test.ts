import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CLIENT_ENV } from '../src/config/env.js';
import { getServerBusinessMode } from '../server/envConfig.js';
import { SERVICE_FULFILLMENT_MATRIX } from '../src/data/fulfillmentPolicy.js';
import {
  PAYOS_FIXTURE_TAG,
  PAYOS_SANDBOX_SCENARIOS,
  evaluatePayOsSandboxScenario,
  signPayOsSandboxPayload,
  verifyPayOsSandboxSignature,
} from '../server/services/payosSandboxFixtures.js';

const ROOT = process.cwd();

function countApiFiles(dir: string): number {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      total += countApiFiles(full);
    } else if (/\.(ts|js|mjs|cjs)$/.test(entry.name)) {
      total += 1;
    }
  }
  return total;
}

describe('NEXO ONE ASIA V6.3.0 — Final Production Hardening & Go-Live Accelerator', () => {
  it('synchronizes V6.3.0 version, precommercial safety locks, robots noindex, and 12/12 Vercel API budget', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as {
      version: string;
      scripts: Record<string, string>;
    };
    expect(pkg.version).toBe('6.3.0');
    expect(pkg.scripts.lint).toContain('eslint .');
    expect(pkg.scripts.lint).toContain('scripts/lint-ts-security.mjs');
    expect(CLIENT_ENV.version).toBe('V6.3.0');
    expect(getServerBusinessMode()).toBe('precommercial');

    const envExample = fs.readFileSync(path.join(ROOT, '.env.example'), 'utf8');
    for (const flag of [
      'PAYMENT_ENABLED="false"',
      'LIVE_PAYMENT_ENABLED="false"',
      'PAYMENT_SANDBOX_ENABLED="false"',
      'AUTO_REFUND_ENABLED="false"',
      'REAL_PAYOUT_ENABLED="false"',
      'AUTO_SETTLEMENT_ENABLED="false"',
    ]) {
      expect(envExample).toContain(flag);
    }

    const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    expect(indexHtml).toMatch(/noindex,\s*nofollow/i);

    const robots = fs.readFileSync(path.join(ROOT, 'public/robots.txt'), 'utf8');
    expect(robots).toContain('Disallow: /');
    expect(robots).toContain('V6.3.0');

    expect(countApiFiles(path.join(ROOT, 'api'))).toBe(12);
  });

  it('evaluates all 7 isolated PayOS sandbox scenarios deterministically with HMAC signature checks', () => {
    expect(PAYOS_SANDBOX_SCENARIOS).toHaveLength(7);
    const seen = new Set<string>(['evt_payos_990001001_1']);

    for (const scenario of PAYOS_SANDBOX_SCENARIOS) {
      expect(scenario.fixtureTag).toBe(PAYOS_FIXTURE_TAG);
      const outcome = evaluatePayOsSandboxScenario(
        scenario,
        seen,
        scenario.id === 'payos_fx_delayed'
      );
      expect(outcome).toBe(scenario.expectedOutcome);
    }

    const samplePayload = {
      orderCode: 990001001,
      amount: 199000,
      description: 'NEXO-TEST-ISOLATED',
    };
    const testSecret = 'sandbox-fixture-secret-only';
    const sig = signPayOsSandboxPayload(samplePayload, testSecret);
    expect(verifyPayOsSandboxSignature(samplePayload, sig, testSecret)).toBe(true);
    expect(
      verifyPayOsSandboxSignature({ ...samplePayload, amount: 1 }, sig, testSecret)
    ).toBe(false);
    expect(verifyPayOsSandboxSignature(samplePayload, '', testSecret)).toBe(false);
  });

  it('distinguishes live domain lookup from manual/pending provisioning without false automation claims', () => {
    expect(SERVICE_FULFILLMENT_MATRIX.length).toBe(7);
    const domains = SERVICE_FULFILLMENT_MATRIX.find((m) => m.category === 'domains');
    expect(domains?.lookupMode).toBe('AUTOMATED_LIVE');
    expect(domains?.provisioningMode).toBe('MANUAL_REQUIRED');

    const cloud = SERVICE_FULFILLMENT_MATRIX.find((m) => m.category === 'cloud');
    expect(cloud?.provisioningMode).toBe('PROVIDER_PENDING');

    for (const policy of SERVICE_FULFILLMENT_MATRIX) {
      expect(policy.provisioningMode).not.toBe('AUTOMATED_LIVE');
      expect(policy.providerRequired.length).toBeGreaterThan(0);
    }
  });

  it('wires editable bilingual legal policy draft routes in src/App.tsx and labels them pending review', () => {
    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
    for (const routePath of ['/legal', '/terms', '/privacy', '/refund-policy', '/sla']) {
      expect(appSrc).toContain(`path="${routePath}"`);
    }

    const legalSrc = fs.readFileSync(path.join(ROOT, 'src/pages/public/LegalPoliciesPage.tsx'), 'utf8');
    expect(legalSrc).toContain('Pending Professional Review');
    expect(legalSrc).toContain('Chờ rà soát chuyên môn');
  });

  it('enforces real TS/TSX static security linting inside GitHub Actions CI', () => {
    expect(fs.existsSync(path.join(ROOT, 'scripts/lint-ts-security.mjs'))).toBe(true);
    const ci = fs.readFileSync(path.join(ROOT, '.github/workflows/ci.yml'), 'utf8');
    expect(ci).toContain('bun run lint');
    expect(ci).toContain('bun audit --audit-level=high');
    expect(ci).toContain('REQUIRE_FIRESTORE_EMULATOR: "1"');
    expect(ci).toContain('java-version: "21"');
  });
});
