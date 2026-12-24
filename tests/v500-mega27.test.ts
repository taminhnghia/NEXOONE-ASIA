import fs from 'node:fs';
import path from 'node:path';
import type { Request, Response } from 'express';
import { afterEach, describe, expect, it } from 'vitest';
import { CLIENT_ENV } from '../src/config/env.js';
import { getPublicRuntimeConfig, getServerPaymentFeatureFlags } from '../server/envConfig.js';
import { PAYMENT_PLATFORM_VERSION } from '../src/data/paymentCore.js';
import {
  EMAIL_TEMPLATE_REGISTRY,
  renderEmailTemplate,
} from '../server/services/emailService.js';
import {
  ALL_ORDER_LIFECYCLE_STATES,
  assertValidOrderTransition,
  isValidOrderTransition,
  normalizeOrderLifecycleState,
} from '../server/lib/orderLifecycle.js';
import {
  checkDistributedRateLimit,
  probeUpstashConnection,
  reportServerErrorToSentry,
} from '../server/lib/monitoring.js';
import {
  buildProductionReadinessSummary,
  evaluateCommercialLaunchGates,
  runSafeReadinessTest,
} from '../server/services/readinessService.js';
import { opsHandler } from '../server/handlers/opsApi.js';

function createMockRes() {
  let statusCode = 200;
  let body: Record<string, unknown> = {};
  const res = {
    setHeader() {},
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(payload: Record<string, unknown>) {
      body = payload;
      return res;
    },
  } as unknown as Response;
  return { res, getStatus: () => statusCode, getBody: () => body };
}

describe('Super Mega Prompt 27–29 Final (V5.1.0) — Commercial Production Readiness', () => {
  const envSnapshot = { ...process.env };

  afterEach(() => {
    for (const key of Object.keys(process.env)) {
      if (!(key in envSnapshot)) delete process.env[key];
    }
    Object.assign(process.env, envSnapshot);
  });

  it('synchronizes V5.1.0, preserves V4.0.2 runtime guards, and keeps Vercel API budget <= 12', () => {
    expect(CLIENT_ENV.version).toBe('V5.1.0');
    expect(PAYMENT_PLATFORM_VERSION).toBe('V5.1.0');
    expect(getPublicRuntimeConfig().version).toBe('V5.1.0');

    const pkg = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8')
    ) as { version: string; dependencies: Record<string, string> };
    expect(pkg.version).toBe('5.1.0');
    expect(pkg.dependencies['firebase-admin']).toMatch(/^13\./);

    const apiFiles = fs
      .readdirSync(path.resolve(process.cwd(), 'api'))
      .filter((f) => f.endsWith('.ts') || f.endsWith('.js'));
    expect(apiFiles.length).toBeLessThanOrEqual(12);
  });

  it('provides 18 XSS-safe bilingual (vi/en) transactional email templates', () => {
    expect(EMAIL_TEMPLATE_REGISTRY.length).toBe(18);
    const requiredKeys = [
      'payment_failure',
      'domain_registration_confirmation',
      'domain_expiration_reminder',
      'invoice_notification',
      'refund_notification',
      'partner_onboarding',
      'admin_alert',
    ];
    for (const key of requiredKeys) {
      expect(EMAIL_TEMPLATE_REGISTRY.some((t) => t.key === key)).toBe(true);
    }

    const vi = renderEmailTemplate(
      'domain_expiration_reminder',
      {
        recipientName: '<script>alert(1)</script>Minh',
        serviceName: 'nexoone.asia',
        dueDate: '2027-01-15',
        portalUrl: 'javascript:alert(1)',
      },
      'vi'
    );
    expect(vi.htmlBody).not.toContain('<script>');
    expect(vi.htmlBody).not.toContain('javascript:');
    expect(vi.htmlBody).toContain('lang="vi"');

    const en = renderEmailTemplate(
      'refund_notification',
      {
        recipientName: 'Alex',
        referenceCode: 'NEXO-ORD-500',
        amountLabel: '500.000 đ',
        summary: 'Refund approved',
      },
      'en'
    );
    expect(en.htmlBody).toContain('lang="en"');
    expect(en.htmlBody).toContain('Open Management Portal');
  });

  it('enforces valid transitions across all 11 Order Lifecycle 360 states', () => {
    expect(ALL_ORDER_LIFECYCLE_STATES).toHaveLength(11);
    expect(normalizeOrderLifecycleState('awaiting_payment')).toBe('PENDING_PAYMENT');
    expect(normalizeOrderLifecycleState('completed')).toBe('FULFILLED');
    expect(normalizeOrderLifecycleState('canceled')).toBe('CANCELLED');

    expect(isValidOrderTransition('DRAFT', 'PENDING_PAYMENT')).toBe(true);
    expect(isValidOrderTransition('PENDING_PAYMENT', 'PAID')).toBe(true);
    expect(isValidOrderTransition('PAID', 'PROCESSING')).toBe(true);
    expect(isValidOrderTransition('PROCESSING', 'FULFILLED')).toBe(true);
    expect(isValidOrderTransition('FULFILLED', 'ACTIVE')).toBe(true);
    expect(isValidOrderTransition('ACTIVE', 'EXPIRED')).toBe(true);
    expect(isValidOrderTransition('PAID', 'REFUND_PENDING')).toBe(true);
    expect(isValidOrderTransition('REFUND_PENDING', 'REFUNDED')).toBe(true);

    expect(isValidOrderTransition('DRAFT', 'REFUNDED')).toBe(false);
    expect(isValidOrderTransition('CANCELLED', 'PAID')).toBe(false);
    expect(isValidOrderTransition('REFUNDED', 'ACTIVE')).toBe(false);
    expect(() => assertValidOrderTransition('CANCELLED', 'ACTIVE')).toThrow();
  });

  it('falls back safely when Upstash Redis and Sentry env vars are not configured', async () => {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    delete process.env.SENTRY_DSN;

    const rl = await checkDistributedRateLimit('test_v500_key', 5, 60_000);
    expect(rl.allowed).toBe(true);
    expect(rl.backend).toBe('in_memory');

    const up = await probeUpstashConnection();
    expect(up.ok).toBe(false);
    expect(up.status).toBe('NOT_CONFIGURED');

    const sentry = reportServerErrorToSentry({ event: 'unit_test_err', requestId: 'req_1' });
    expect(sentry.dispatched).toBe(false);
    expect(sentry.reason).toBe('NOT_CONFIGURED');
  });

  it('exposes 18 readiness cards, never marks env-only secrets as VERIFIED, and enforces 7 launch locks', async () => {
    process.env.WEBHOOK_SIGNING_SECRET = 'FAKE_WEBHOOK_SECRET_DO_NOT_LEAK_500';
    process.env.PAYOS_CHECKSUM_KEY = 'FAKE_PAYOS_CHECKSUM_500';

    const summary = buildProductionReadinessSummary();
    expect(summary.counts.total).toBe(18);
    const ids = summary.integrations.map((i) => i.id);
    expect(ids).toContain('resend_inbound');
    expect(ids).toContain('resend_webhook');
    expect(ids).toContain('automation_scheduler');
    expect(ids).toContain('webhook');
    expect(ids).toContain('backup_recovery');
    expect(ids).toContain('legal_commercial');

    const serialized = JSON.stringify(summary);
    expect(serialized).not.toContain('FAKE_WEBHOOK_SECRET_DO_NOT_LEAK_500');
    expect(serialized).not.toContain('FAKE_PAYOS_CHECKSUM_500');

    const webhookCard = summary.integrations.find((i) => i.id === 'webhook');
    expect(webhookCard?.status).toBe('PARTIAL');

    const webhookProbe = await runSafeReadinessTest('webhook');
    expect(webhookProbe.status).toBe('PARTIAL');

    const control = evaluateCommercialLaunchGates();
    expect(control.canActivateCommercial).toBe(false);
    expect(control.gates).toHaveLength(7);

    const flags = getServerPaymentFeatureFlags();
    expect(Object.values(flags).every((v) => v === false)).toBe(true);

    const req = {
      method: 'POST',
      query: { action: 'readiness_test' },
      headers: {},
      body: { testKey: 'webhook' },
    } as unknown as Request;
    const mock = createMockRes();
    await opsHandler(req, mock.res);
    expect(mock.getStatus()).toBe(401);
  });
});
