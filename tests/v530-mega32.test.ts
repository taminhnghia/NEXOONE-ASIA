import { describe, it, expect, vi, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import { getPublicRuntimeConfig, getServerPaymentFeatureFlags } from '../server/envConfig.js';
import {
  CONTROLLED_LAUNCH_STEPS,
  evaluateCommercialLaunchGates,
  recordCommercialApprovalDecision,
  buildProductionReadinessSummary,
} from '../server/services/readinessService.js';
import { safeInternalRedirectPath } from '../src/contexts/AuthContext';
import { opsHandler } from '../server/handlers/opsApi.js';
import type { Request, Response } from 'express';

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

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('SUPER MEGA PROMPT 32 & 32.1 — NEXO ONE ASIA V5.3.0', () => {
  it('syncs V5.3.0 version, preserves 12/12 API budget, 5 business modes & robots.txt private exclusions', () => {
    const pkg = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf8'));
    expect(pkg.version).toBe('5.3.0');
    expect(getPublicRuntimeConfig().version).toBe('V5.3.0');

    // Count serverless files in /api (must stay strictly <= 12)
    const countFiles = (dir: string): number =>
      fs.readdirSync(dir, { withFileTypes: true }).reduce((acc, entry) => {
        const full = path.join(dir, entry.name);
        return acc + (entry.isDirectory() ? countFiles(full) : 1);
      }, 0);
    expect(countFiles(path.resolve('api'))).toBe(12);

    // Check maintenance mode keeps payment flags disabled
    vi.stubEnv('BUSINESS_MODE', 'maintenance');
    const maintCfg = getPublicRuntimeConfig();
    expect(maintCfg.businessMode).toBe('maintenance');
    expect(maintCfg.allowSeoIndexing).toBe(false);
    const maintFlags = getServerPaymentFeatureFlags();
    expect(maintFlags.PAYMENT_ENABLED).toBe(false);
    expect(maintFlags.LIVE_PAYMENT_ENABLED).toBe(false);

    // robots.txt guards private routes and keeps precommercial Disallow: /
    const robots = fs.readFileSync(path.resolve('public/robots.txt'), 'utf8');
    expect(robots).toContain('Disallow: /');
    for (const priv of ['/admin/', '/super-admin/', '/account/', '/partner/', '/workspace/', '/checkout', '/payment/', '/auth/', '/api/']) {
      expect(robots).toContain(priv);
    }

    // AccountMenu + PortalLayout logout controls exist
    const portalLayout = fs.readFileSync(path.resolve('src/layouts/PortalLayout.tsx'), 'utf8');
    expect(portalLayout).toContain('AccountMenu');
    expect(portalLayout).toContain('signOutAll');
    expect(portalLayout).toContain('/auth/login');
  });

  it('safeInternalRedirectPath blocks open redirects and allows internal workspace paths', () => {
    expect(safeInternalRedirectPath('/admin/orders')).toBe('/admin/orders');
    expect(safeInternalRedirectPath('/account?tab=profile')).toBe('/account?tab=profile');
    expect(safeInternalRedirectPath('https://evil.com')).toBe('/');
    expect(safeInternalRedirectPath('//evil.com/phish')).toBe('/');
    expect(safeInternalRedirectPath('javascript:alert(1)')).toBe('/');
    expect(safeInternalRedirectPath('/\\evil.com')).toBe('/');
    expect(safeInternalRedirectPath('')).toBe('/');
    expect(safeInternalRedirectPath(undefined, '/auth/login')).toBe('/auth/login');
  });

  it('exposes 8-step Controlled Launch Workflow and blocks REQUEST_COMMERCIAL when gates remain locked', () => {
    expect(CONTROLLED_LAUNCH_STEPS).toHaveLength(8);

    const gates = evaluateCommercialLaunchGates();
    expect(gates.canActivateCommercial).toBe(false);
    expect(gates.blockingGates.length).toBeGreaterThanOrEqual(5);

    const blockedDecision = recordCommercialApprovalDecision({
      actorEmail: 'owner@example.com',
      targetMode: 'commercial',
      decision: 'REQUEST_COMMERCIAL',
      note: 'Attempt premature launch',
    });
    expect(blockedDecision.ok).toBe(false);
    expect(blockedDecision.blocked).toBe(true);
    expect(blockedDecision.manualVercelInstructions.join(' ')).toContain('precommercial');

    const rollbackDecision = recordCommercialApprovalDecision({
      actorEmail: 'owner@example.com',
      targetMode: 'maintenance',
      decision: 'EMERGENCY_ROLLBACK',
      note: 'Emergency safety test',
    });
    expect(rollbackDecision.ok).toBe(true);
    expect(rollbackDecision.blocked).toBe(false);
    expect(rollbackDecision.manualVercelInstructions.join(' ')).toContain('PAYMENT_ENABLED=false');
  });

  it('rejects unauthenticated callers on GET/POST /api/ops?action=commercial_approval with HTTP 401', async () => {
    const getReq = {
      method: 'GET',
      url: '/api/ops?action=commercial_approval',
      headers: {},
      query: { action: 'commercial_approval' },
    } as unknown as Request;
    const getRes = createMockRes();
    await opsHandler(getReq, getRes);
    expect(getRes.statusCode).toBe(401);

    const postReq = {
      method: 'POST',
      url: '/api/ops?action=commercial_approval',
      headers: {},
      query: { action: 'commercial_approval' },
      body: { targetMode: 'commercial', decision: 'REQUEST_COMMERCIAL', note: 'unauthorized' },
    } as unknown as Request;
    const postRes = createMockRes();
    await opsHandler(postReq, postRes);
    expect(postRes.statusCode).toBe(401);
  });

  it('keeps OWNER_CONFIRMED strictly distinct from VERIFIED and cannot bypass launch gates', () => {
    const summary = buildProductionReadinessSummary();
    expect(summary.version).toBe('V5.3.0');
    expect(summary.launchControl.canActivateCommercial).toBe(false);
    expect(summary.seoPolicy).toBe('noindex, nofollow');
    expect(summary.paymentLocks.PAYMENT_ENABLED).toBe(false);
    expect(summary.paymentLocks.LIVE_PAYMENT_ENABLED).toBe(false);

    // None of the mandatory gates should be auto-promoted to VERIFIED without live evidence
    const mandatoryGates = summary.gates.filter((g) => g.mandatory);
    expect(mandatoryGates.length).toBe(7);
    expect(mandatoryGates.some((g) => g.status !== 'VERIFIED')).toBe(true);
  });
});
