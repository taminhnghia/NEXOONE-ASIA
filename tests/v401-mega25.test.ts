import fs from 'node:fs';
import path from 'node:path';
import type { Request, Response } from 'express';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CLIENT_ENV } from '../src/config/env.js';
import { getPublicRuntimeConfig, getServerPaymentFeatureFlags } from '../server/envConfig.js';
import { PAYMENT_PLATFORM_VERSION } from '../src/data/paymentCore.js';
import { opsHandler } from '../server/handlers/opsApi.js';
import {
  clearEmailDeliveryLogsForTest,
  dispatchTransactionalEmail,
  probeEmailProviderConnection,
} from '../server/services/emailService.js';
import {
  buildProductionReadinessSummary,
  evaluateCommercialLaunchGates,
  runSafeReadinessTest,
} from '../server/services/readinessService.js';

function createMockRes() {
  let statusCode = 200;
  let body: Record<string, unknown> = {};
  const headers: Record<string, string> = {};
  const res = {
    setHeader(key: string, val: string) {
      headers[key.toLowerCase()] = val;
    },
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(payload: Record<string, unknown>) {
      body = payload;
      return res;
    },
  } as unknown as Response;
  return {
    res,
    getStatus: () => statusCode,
    getBody: () => body,
  };
}

describe('Super Mega Prompt 25 (V4.0.1) — Production Acceptance & Launch Control', () => {
  const envSnapshot = { ...process.env };

  beforeEach(() => {
    clearEmailDeliveryLogsForTest();
  });

  afterEach(() => {
    for (const key of Object.keys(process.env)) {
      if (!(key in envSnapshot)) delete process.env[key];
    }
    Object.assign(process.env, envSnapshot);
    clearEmailDeliveryLogsForTest();
  });

  it('synchronizes version V4.0.1, Node >=22 engine, www redirect, noindex, and 12 API budget', () => {
    expect(CLIENT_ENV.version).toBe('V5.3.0');
    expect(PAYMENT_PLATFORM_VERSION).toBe('V5.3.0');
    expect(getPublicRuntimeConfig().version).toBe('V5.3.0');

    const pkg = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8')
    ) as { version: string; engines?: { node?: string }; devDependencies?: Record<string, string> };
    expect(pkg.version).toBe('5.3.0');
    expect(pkg.engines?.node).toBe('>=22.0.0');
    expect(pkg.devDependencies?.esbuild).toMatch(/^\^0\.2[78]\./);

    const vercel = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf8')
    ) as {
      redirects?: Array<{
        has?: Array<{ type: string; value: string }>;
        destination: string;
        permanent?: boolean;
      }>;
    };
    const wwwRedirect = (vercel.redirects ?? []).find(
      (r) =>
        r.permanent === true &&
        r.destination.startsWith('https://nexoone.asia') &&
        (r.has ?? []).some((h) => h.type === 'host' && h.value === 'www.nexoone.asia')
    );
    expect(wwwRedirect).toBeDefined();

    const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    expect(html).toContain('noindex, nofollow');

    const apiFiles = fs
      .readdirSync(path.resolve(process.cwd(), 'api'))
      .filter((f) => f.endsWith('.ts') || f.endsWith('.js'));
    expect(apiFiles.length).toBeLessThanOrEqual(12);
  });

  it('exposes all 12 integration cards with missingEnvVars and never leaks secret values', () => {
    const fakePayosSecret = 'SUPER_SECRET_PAYOS_KEY_999';
    const fakeResendSecret = 're_SUPER_SECRET_RESEND_888';
    const fakeFbSecret = 'SUPER_SECRET_FB_777';
    process.env.PAYOS_API_KEY = fakePayosSecret;
    process.env.EMAIL_PROVIDER_API_KEY = fakeResendSecret;
    process.env.FACEBOOK_CLIENT_SECRET = fakeFbSecret;

    const summary = buildProductionReadinessSummary();
    expect(summary.counts.total).toBe(18);
    expect(summary.integrations.map((i) => i.id)).toEqual([
      'vercel',
      'firebase_admin',
      'firestore_named_db',
      'firebase_auth',
      'payos',
      'resend',
      'resend_inbound',
      'resend_webhook',
      'automation_scheduler',
      'dns_https',
      'sentry',
      'upstash',
      'einvoice',
      'domain_registrar',
      'facebook_oauth',
      'webhook',
      'backup_recovery',
      'legal_commercial',
    ]);

    for (const item of summary.integrations) {
      expect(Array.isArray(item.missingEnvVars)).toBe(true);
      expect(item.stepsVi.length).toBeGreaterThanOrEqual(2);
      expect(item.safeTestKey).toBe(item.id);
      expect(item.consoleUrl).toMatch(/^https:\/\//);
    }

    const serialized = JSON.stringify(summary);
    expect(serialized).not.toContain(fakePayosSecret);
    expect(serialized).not.toContain(fakeResendSecret);
    expect(serialized).not.toContain(fakeFbSecret);
  });

  it('enforces unified 7-gate commercial launch lock and keeps all 6 payment flags false', () => {
    const control = evaluateCommercialLaunchGates();
    expect(control.gates.map((g) => g.gate)).toEqual([
      'G16',
      'G17',
      'G18',
      'EMAIL',
      'LEGAL_TAX',
      'SECURITY',
      'OWNER',
    ]);
    expect(control.canActivateCommercial).toBe(false);
    expect(control.blockingGates.length).toBeGreaterThan(0);

    const flags = getServerPaymentFeatureFlags();
    expect(flags.PAYMENT_ENABLED).toBe(false);
    expect(flags.LIVE_PAYMENT_ENABLED).toBe(false);
    expect(flags.PAYMENT_SANDBOX_ENABLED).toBe(false);
    expect(flags.AUTO_REFUND_ENABLED).toBe(false);
    expect(flags.REAL_PAYOUT_ENABLED).toBe(false);
    expect(flags.AUTO_SETTLEMENT_ENABLED).toBe(false);
  });

  it('prevents duplicate email notifications via idempotencyKey and probes honestly without API key', async () => {
    delete process.env.EMAIL_PROVIDER_API_KEY;
    delete process.env.EMAIL_FROM;

    const first = await dispatchTransactionalEmail({
      templateKey: 'order_confirmation',
      toEmail: 'customer@example.com',
      variables: { orderCode: 'NX-2501', amount: '1.200.000 đ' },
      idempotencyKey: 'order_confirmation:NX-2501',
    });
    expect(first.status).toBe('NOT_CONFIGURED');
    expect(first.duplicate).toBeUndefined();

    const second = await dispatchTransactionalEmail({
      templateKey: 'order_confirmation',
      toEmail: 'customer@example.com',
      variables: { orderCode: 'NX-2501', amount: '1.200.000 đ' },
      idempotencyKey: 'order_confirmation:NX-2501',
    });
    expect(second.status).toBe('SKIPPED_DUPLICATE');
    expect(second.duplicate).toBe(true);

    const probe = await probeEmailProviderConnection();
    expect(probe.ok).toBe(false);
    expect(probe.status).toBe('NOT_CONFIGURED');
  });

  it('never fakes success on safe readiness tests for unconfigured critical services', async () => {
    delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    delete process.env.EMAIL_PROVIDER_API_KEY;
    delete process.env.PAYOS_CLIENT_ID;
    delete process.env.PAYOS_API_KEY;
    delete process.env.PAYOS_CHECKSUM_KEY;
    delete process.env.PAYOS_MERCHANT_ACCOUNT_NUMBER;

    const fb = await runSafeReadinessTest('firebase_admin');
    expect(fb.ok).toBe(false);
    expect(fb.status).toBe('BLOCKED_OWNER_ACTION');

    const resend = await runSafeReadinessTest('resend');
    expect(resend.ok).toBe(false);
    expect(resend.status).toBe('NOT_CONFIGURED');

    const payos = await runSafeReadinessTest('payos');
    expect(payos.ok).toBe(false);
    expect(payos.status).toBe('BLOCKED_OWNER_ACTION');
  });

  it('rejects unauthenticated POST /api/ops?action=readiness_test with HTTP 401', async () => {
    const req = {
      method: 'POST',
      query: { action: 'readiness_test' },
      headers: {},
      body: { testKey: 'vercel' },
    } as unknown as Request;
    const { res, getStatus, getBody } = createMockRes();
    await opsHandler(req, res);
    expect(getStatus()).toBe(401);
    expect(getBody().ok).toBe(false);
  });
});
