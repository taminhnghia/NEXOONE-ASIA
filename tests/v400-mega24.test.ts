import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  getAllowedOrigins,
  getPublicRuntimeConfig,
  getServerPaymentFeatureFlags,
  VERCEL_FALLBACK_URL,
} from '../server/envConfig.js';
import { isAllowedRequestOrigin } from '../server/oauthHelpers.js';
import {
  clearEmailDeliveryLogsForTest,
  dispatchTransactionalEmail,
  EMAIL_DNS_REQUIREMENTS,
  EMAIL_TEMPLATE_REGISTRY,
  listEmailDeliveryLogs,
  maskEmailAddress,
  renderEmailTemplate,
} from '../server/services/emailService.js';
import { buildProductionReadinessSummary } from '../server/services/readinessService.js';
import { opsHandler } from '../server/handlers/opsApi.js';
import { CLIENT_ENV, VERCEL_FALLBACK_URL as CLIENT_FALLBACK_URL } from '../src/config/env.js';

const ORIGINAL_ENV = { ...process.env };

function createMockResponse() {
  const headers: Record<string, string> = {};
  let statusCode = 0;
  let body: Record<string, unknown> = {};
  const res = {
    setHeader: (k: string, v: string) => {
      headers[k.toLowerCase()] = String(v);
    },
    status: (code: number) => {
      statusCode = code;
      return {
        json: (payload: Record<string, unknown>) => {
          body = payload;
        },
      };
    },
  };
  return {
    res: res as unknown as Parameters<typeof opsHandler>[1],
    getStatus: () => statusCode,
    getBody: () => body,
    getHeaders: () => headers,
  };
}

describe('Super Mega Prompt 24 (V4.0.0) — NEXO ONE ASIA Commercial Readiness', () => {
  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    clearEmailDeliveryLogsForTest();
  });

  it('migrates repository and deployment defaults to NEXOONE-ASIA and V4.0.0', () => {
    expect(VERCEL_FALLBACK_URL).toBe('https://nexoone-asia.vercel.app');
    expect(CLIENT_FALLBACK_URL).toBe('https://nexoone-asia.vercel.app');
    expect(CLIENT_ENV.version).toBe('V6.3.2');

    const pub = getPublicRuntimeConfig();
    expect(pub.appName).toBe('NEXO ONE ASIA');
    expect(pub.version).toBe('V6.3.2');
    expect(pub.businessMode).toBe('precommercial');
    expect(pub.allowSeoIndexing).toBe(false);

    const allowed = getAllowedOrigins();
    expect(allowed).toContain('https://nexoone.asia');
    expect(allowed).toContain('https://nexoone-asia.vercel.app');
    expect(allowed).not.toContain('https://nexo-one-drab.vercel.app');

    expect(
      isAllowedRequestOrigin({
        headers: { origin: 'https://nexoone-asia.vercel.app' },
      } as unknown as Parameters<typeof isAllowedRequestOrigin>[0])
    ).toBe(true);
    expect(
      isAllowedRequestOrigin({
        headers: { origin: 'https://evil-attacker.example' },
      } as unknown as Parameters<typeof isAllowedRequestOrigin>[0])
    ).toBe(false);
  });

  it('supports optional LEGACY_ALLOWED_ORIGINS for smooth migration transition', () => {
    process.env.LEGACY_ALLOWED_ORIGINS = 'https://legacy.example.com';
    expect(getAllowedOrigins()).toContain('https://legacy.example.com');
    expect(
      isAllowedRequestOrigin({
        headers: { origin: 'https://legacy.example.com' },
      } as unknown as Parameters<typeof isAllowedRequestOrigin>[0])
    ).toBe(true);
  });

  it('keeps all commercial payment flags locked false and noindex/nofollow active', () => {
    const flags = getServerPaymentFeatureFlags();
    expect(flags.PAYMENT_ENABLED).toBe(false);
    expect(flags.LIVE_PAYMENT_ENABLED).toBe(false);
    expect(flags.PAYMENT_SANDBOX_ENABLED).toBe(false);
    expect(flags.AUTO_REFUND_ENABLED).toBe(false);
    expect(flags.REAL_PAYOUT_ENABLED).toBe(false);
    expect(flags.AUTO_SETTLEMENT_ENABLED).toBe(false);

    const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    expect(html).toContain('noindex, nofollow');
  });

  it('provides all 11 transactional email templates with XSS-safe HTML escaping and DNS SPF/DKIM/DMARC records', () => {
    expect(EMAIL_TEMPLATE_REGISTRY.length).toBe(18);
    const purposes = EMAIL_DNS_REQUIREMENTS.map((r) => r.purpose);
    expect(purposes).toContain('SPF');
    expect(purposes).toContain('DKIM');
    expect(purposes).toContain('DMARC');

    const rendered = renderEmailTemplate('order_confirmation', {
      recipientName: '<script>alert(1)</script>',
      referenceCode: 'NEXO-ORD-2026-000001',
      amountLabel: '1.000.000đ',
      portalUrl: 'javascript:alert(1)',
    });
    expect(rendered.htmlBody).not.toContain('<script>');
    expect(rendered.htmlBody).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(rendered.htmlBody).not.toContain('href="javascript:');
    expect(rendered.htmlBody).toContain('href="https://nexoone.asia"');
  });

  it('never fakes successful email delivery when provider credentials are missing and masks recipient in logs', async () => {
    delete process.env.EMAIL_PROVIDER_API_KEY;
    delete process.env.EMAIL_FROM;

    const result = await dispatchTransactionalEmail({
      templateKey: 'welcome',
      toEmail: 'customer.secret@example.com',
      variables: { recipientName: 'Minh', portalUrl: 'https://nexoone.asia/account' },
    });
    expect(result.ok).toBe(false);
    expect(result.status).toBe('NOT_CONFIGURED');
    expect(result.provider).toBe('none');

    const logs = listEmailDeliveryLogs();
    expect(logs.length).toBe(1);
    expect(logs[0].recipientMasked).toBe(maskEmailAddress('customer.secret@example.com'));
    expect(logs[0].recipientMasked).not.toContain('customer.secret');
  });

  it('respects user opt-out for optional email notifications', async () => {
    const result = await dispatchTransactionalEmail({
      templateKey: 'renewal_reminder',
      toEmail: 'user@example.com',
      variables: { serviceName: 'Hosting Pro', dueDate: '2026-12-31' },
      userOptedOut: true,
    });
    expect(result.status).toBe('SKIPPED_PREFERENCE');
  });

  it('never leaks secret values from buildProductionReadinessSummary even when secrets are set', () => {
    process.env.SESSION_SECRET = 'ULTRA_SECRET_SESSION_VALUE_999';
    process.env.PAYOS_API_KEY = 'ULTRA_SECRET_PAYOS_KEY_888';
    process.env.EMAIL_PROVIDER_API_KEY = 'ULTRA_SECRET_EMAIL_KEY_777';
    process.env.EMAIL_FROM = 'noreply@nexoone.asia';
    process.env.FIREBASE_PRIVATE_KEY = 'ULTRA_SECRET_PRIVATE_KEY_666';

    const summary = buildProductionReadinessSummary();
    const serialized = JSON.stringify(summary);
    expect(serialized).not.toContain('ULTRA_SECRET_SESSION_VALUE_999');
    expect(serialized).not.toContain('ULTRA_SECRET_PAYOS_KEY_888');
    expect(serialized).not.toContain('ULTRA_SECRET_EMAIL_KEY_777');
    expect(serialized).not.toContain('ULTRA_SECRET_PRIVATE_KEY_666');
    expect(summary.repositoryUrl).toBe('https://github.com/taminhnghia/NEXOONE-ASIA');
    expect(summary.vercelUrl).toBe('https://nexoone-asia.vercel.app');
    expect(summary.counts.commercialBlockers).toBeGreaterThan(0);
    expect(summary.gates.map((g) => g.gate)).toEqual([
      'G16',
      'G17',
      'G18',
      'EMAIL',
      'LEGAL_TAX',
      'SECURITY',
      'OWNER',
    ]);
  });

  it('enforces authentication (401) on admin-only /api/ops actions while keeping email_templates public metadata safe', async () => {
    const publicMock = createMockResponse();
    await opsHandler(
      { method: 'GET', query: { action: 'email_templates' }, headers: {} } as unknown as Parameters<typeof opsHandler>[0],
      publicMock.res
    );
    expect(publicMock.getStatus()).toBe(200);
    expect((publicMock.getBody().data as Record<string, unknown>).count).toBe(18);

    for (const action of ['email_logs', 'readiness_summary']) {
      const m = createMockResponse();
      await opsHandler(
        { method: 'GET', query: { action }, headers: {} } as unknown as Parameters<typeof opsHandler>[0],
        m.res
      );
      expect(m.getStatus()).toBe(401);
    }

    const previewMock = createMockResponse();
    await opsHandler(
      { method: 'POST', query: { action: 'email_preview' }, headers: {}, body: { templateKey: 'welcome' } } as unknown as Parameters<typeof opsHandler>[0],
      previewMock.res
    );
    expect(previewMock.getStatus()).toBe(401);
  });

  it('preserves Vercel Hobby API file count <= 12 and esbuild compatibility with Vite 8', () => {
    const apiFiles = fs
      .readdirSync(path.resolve(process.cwd(), 'api'))
      .filter((f) => /\.(ts|js|mjs|cjs)$/.test(f));
    expect(apiFiles.length).toBeLessThanOrEqual(12);

    const pkg = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8')) as {
      version: string;
      devDependencies: Record<string, string>;
    };
    expect(pkg.version).toBe('6.3.2');
    expect(pkg.devDependencies.esbuild).toMatch(/^\^0\.2[78]\./);
  });
});
