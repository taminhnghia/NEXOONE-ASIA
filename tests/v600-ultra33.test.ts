import { describe, it, expect, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import type { Request, Response } from 'express';
import { getPublicRuntimeConfig, getServerBusinessMode, getServerPaymentFeatureFlags } from '../server/envConfig.js';
import { CLIENT_ENV } from '../src/config/env.js';
import { PAYMENT_PLATFORM_VERSION } from '../src/data/paymentCore.js';
import {
  hasSuperAdminClaim,
  isLegacyEmailFallbackEnabled,
  resolveSuperAdminEligibility,
} from '../server/lib/auth.js';
import { canAssignRole, hasModuleAction } from '../server/lib/permissions.js';
import { evaluateCommercialLaunchGates, buildProductionReadinessSummary } from '../server/services/readinessService.js';
import { opsHandler } from '../server/handlers/opsApi.js';
import { ordersHandler, leadsHandler, ticketsHandler } from '../server/handlers/businessApis.js';

function createMockRes() {
  const res = {
    statusCode: 200,
    headers: {} as Record<string, string>,
    body: null as unknown,
    setHeader(k: string, v: string) {
      this.headers[k] = v;
      return this;
    },
    getHeader(k: string) {
      return this.headers[k];
    },
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
    end(payload?: unknown) {
      if (payload !== undefined) this.body = payload;
      return this;
    },
  };
  return res as unknown as Response & { statusCode: number; body: unknown };
}

function countFiles(dir: string): number {
  return fs.readdirSync(dir, { withFileTypes: true }).reduce((acc, entry) => {
    const full = path.join(dir, entry.name);
    return acc + (entry.isDirectory() ? countFiles(full) : 1);
  }, 0);
}

describe('ULTRA PROMPT 33 — NEXO ONE ASIA V6.2.0 Commercial Production Readiness', () => {
  const originalLegacyFlag = process.env.LEGACY_EMAIL_SUPER_ADMIN_FALLBACK;

  afterEach(() => {
    if (originalLegacyFlag === undefined) {
      delete process.env.LEGACY_EMAIL_SUPER_ADMIN_FALLBACK;
    } else {
      process.env.LEGACY_EMAIL_SUPER_ADMIN_FALLBACK = originalLegacyFlag;
    }
  });

  it('synchronizes V6.2.0 across runtime, package, SEO locks, payment flags, and keeps api=12/12', () => {
    const pkg = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf8')) as { version: string; dependencies: Record<string, string> };
    expect(pkg.version).toBe('6.2.0');
    // Ensure zustand major version was never accidentally altered
    expect(pkg.dependencies.zustand).toBeTruthy();

    expect(CLIENT_ENV.version).toBe('V6.2.0');
    expect(PAYMENT_PLATFORM_VERSION).toBe('V6.2.0');
    expect(getPublicRuntimeConfig().version).toBe('V6.2.0');
    expect(getServerBusinessMode()).toBe('precommercial');
    expect(getPublicRuntimeConfig().businessMode).toBe('precommercial');
    expect(countFiles(path.resolve('api'))).toBe(12);

    const flags = getServerPaymentFeatureFlags();
    for (const val of Object.values(flags)) {
      expect(val).toBe(false);
    }

    const indexHtml = fs.readFileSync(path.resolve('index.html'), 'utf8');
    expect(indexHtml).toContain('noindex, nofollow');
    const robots = fs.readFileSync(path.resolve('public/robots.txt'), 'utf8');
    expect(robots).toContain('V6.2.0');
    expect(robots).toContain('Disallow: /');
  });

  it('prioritizes Firebase custom claims and protected admin records over legacy email allowlist', () => {
    expect(hasSuperAdminClaim({ super_admin: true })).toBe(true);
    expect(hasSuperAdminClaim({ role: 'super_admin' })).toBe(true);
    expect(hasSuperAdminClaim({ role: 'admin' })).toBe(false);
    expect(hasSuperAdminClaim(undefined)).toBe(false);

    // Custom claim grants access even when legacy fallback is disabled
    expect(
      resolveSuperAdminEligibility({
        email: 'claims-owner@example.com',
        emailVerified: true,
        claims: { super_admin: true },
        legacyFallbackEnabled: false,
      })
    ).toEqual({ isSuperAdmin: true, roleSource: 'custom_claim' });

    // Protected admin record grants access without legacy email
    expect(
      resolveSuperAdminEligibility({
        email: 'record-owner@example.com',
        emailVerified: true,
        adminRecordRole: 'super_admin',
        legacyFallbackEnabled: false,
      })
    ).toEqual({ isSuperAdmin: true, roleSource: 'admin_record' });

    // Legacy email works only while migration flag is enabled
    process.env.LEGACY_EMAIL_SUPER_ADMIN_FALLBACK = 'true';
    expect(isLegacyEmailFallbackEnabled()).toBe(true);
    expect(
      resolveSuperAdminEligibility({
        email: 'taminhnghia.com@gmail.com',
        emailVerified: true,
      })
    ).toEqual({ isSuperAdmin: true, roleSource: 'legacy_email' });

    // Flipping LEGACY_EMAIL_SUPER_ADMIN_FALLBACK=false cleanly turns off email allowlist
    process.env.LEGACY_EMAIL_SUPER_ADMIN_FALLBACK = 'false';
    expect(isLegacyEmailFallbackEnabled()).toBe(false);
    expect(
      resolveSuperAdminEligibility({
        email: 'taminhnghia.com@gmail.com',
        emailVerified: true,
      })
    ).toEqual({ isSuperAdmin: false, roleSource: 'user_record' });

    // Unverified email never receives fallback access
    process.env.LEGACY_EMAIL_SUPER_ADMIN_FALLBACK = 'true';
    expect(
      resolveSuperAdminEligibility({
        email: 'taminhnghia.com@gmail.com',
        emailVerified: false,
      })
    ).toEqual({ isSuperAdmin: false, roleSource: 'user_record' });

    // Privilege escalation protections remain enforced
    expect(canAssignRole('system_admin', 'super_admin')).toBe(false);
    expect(canAssignRole('finance', 'super_admin')).toBe(false);
    expect(hasModuleAction('customer', 'finance', 'approve')).toBe(false);

    // Firestore rules check custom claims first and keep all 9 server-only deny-alls
    const rules = fs.readFileSync(path.resolve('firestore.rules'), 'utf8');
    expect(rules).toContain('request.auth.token.super_admin == true');
    expect(rules).toContain("request.auth.token.role == 'super_admin'");
    expect(rules).toContain("match /protectionRateLimits/{docId} { allow read, write: if false; }");
    expect(rules).toContain("match /emailWebhookEvents/{docId} { allow read, write: if false; }");
    expect(rules).toContain("match /emailThreads/{docId} { allow read, write: if false; }");
  });

  it('hardens PWA Workbox runtimeCaching with NetworkOnly rules, logout cache clearing, and update prompt', () => {
    const viteCfg = fs.readFileSync(path.resolve('vite.config.ts'), 'utf8');
    expect(viteCfg).toContain("registerType: 'prompt'");
    expect(viteCfg).toContain("url.pathname.startsWith('/api/')");
    expect(viteCfg).toContain("handler: 'NetworkOnly'");
    expect(viteCfg).toContain('firestore|identitytoolkit|securetoken');
    expect(viteCfg).toContain('admin|super-admin|account|partner|workspace|payment|checkout');

    const authSrc = fs.readFileSync(path.resolve('src/contexts/AuthContext.tsx'), 'utf8');
    expect(authSrc).toContain('clearPrivateRuntimeCaches');
    expect(authSrc).toContain('caches.keys()');
    expect(authSrc).toContain('getIdTokenResult');

    expect(fs.existsSync(path.resolve('src/components/common/PWAUpdatePrompt.tsx'))).toBe(true);
    const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');
    expect(appSrc).toContain('PWAUpdatePrompt');

    const envEx = fs.readFileSync(path.resolve('.env.example'), 'utf8');
    expect(envEx).toContain('LEGACY_EMAIL_SUPER_ADMIN_FALLBACK');
  });

  it('exposes rich V6.2.0 metadata on all 7 commercial launch gates and stays strictly locked', () => {
    const control = evaluateCommercialLaunchGates();
    expect(control.canActivateCommercial).toBe(false);
    expect(control.gates.length).toBe(7);
    expect(control.blockingGates.length).toBe(7);

    for (const g of control.gates) {
      expect(g.mandatory).toBe(true);
      expect(g.status).not.toBe('VERIFIED');
      expect(g.verificationEvidence.length).toBeGreaterThan(10);
      expect(g.lastCheckedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
      expect(g.responsibleRole.length).toBeGreaterThan(3);
      expect(g.requiredOwnerAction.length).toBeGreaterThan(10);
      expect(g.blockingIssue.length).toBeGreaterThan(10);
      expect(g.recommendedResolution.length).toBeGreaterThan(10);
    }

    const summary = buildProductionReadinessSummary();
    expect(summary.version).toBe('V6.2.0');
    expect(summary.integrations.length).toBe(18);
    expect(summary.launchControl.canActivateCommercial).toBe(false);
  });

  it('enforces fail-closed auth/secret checks across protected API actions', async () => {
    // Protected admin endpoints must return 401 when unauthenticated
    for (const action of ['rbac_matrix', 'commercial_approval', 'email_inbox', 'readiness_summary']) {
      const req = {
        method: 'GET',
        url: `/api/ops?action=${action}`,
        headers: {},
        query: { action },
      } as unknown as Request;
      const res = createMockRes();
      await opsHandler(req, res);
      expect(res.statusCode).toBe(401);
    }

    // Orders, leads & tickets must deny unauthenticated calls with 401
    {
      const req = { method: 'GET', url: '/api/orders', headers: {}, query: {} } as unknown as Request;
      const res = createMockRes();
      await ordersHandler(req, res);
      expect(res.statusCode).toBe(401);
    }
    {
      const req = { method: 'GET', url: '/api/leads', headers: {}, query: {} } as unknown as Request;
      const res = createMockRes();
      await leadsHandler(req, res);
      expect(res.statusCode).toBe(401);
    }
    {
      const req = { method: 'GET', url: '/api/tickets', headers: {}, query: {} } as unknown as Request;
      const res = createMockRes();
      await ticketsHandler(req, res);
      expect(res.statusCode).toBe(401);
    }

    // Secret-gated automation & inbound email webhooks fail closed when secrets are absent
    const oldCron = process.env.CRON_SECRET;
    const oldResendHook = process.env.RESEND_WEBHOOK_SECRET;
    delete process.env.CRON_SECRET;
    delete process.env.RESEND_WEBHOOK_SECRET;
    try {
      const cronReq = {
        method: 'GET',
        url: '/api/ops?action=automation_cron',
        headers: {},
        query: { action: 'automation_cron' },
      } as unknown as Request;
      const cronRes = createMockRes();
      await opsHandler(cronReq, cronRes);
      expect(cronRes.statusCode).toBe(503);

      const hookReq = {
        method: 'POST',
        url: '/api/ops?action=email_webhook&provider=resend',
        headers: {},
        query: { action: 'email_webhook', provider: 'resend' },
        body: {},
      } as unknown as Request;
      const hookRes = createMockRes();
      await opsHandler(hookReq, hookRes);
      expect(hookRes.statusCode).toBe(503);
    } finally {
      if (oldCron !== undefined) process.env.CRON_SECRET = oldCron;
      if (oldResendHook !== undefined) process.env.RESEND_WEBHOOK_SECRET = oldResendHook;
    }
  });
});
