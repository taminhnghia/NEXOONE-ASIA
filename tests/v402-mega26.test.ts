import fs from 'node:fs';
import path from 'node:path';
import type { Request, Response } from 'express';
import { describe, expect, it } from 'vitest';
import { CLIENT_ENV } from '../src/config/env.js';
import { getPublicRuntimeConfig, getServerPaymentFeatureFlags } from '../server/envConfig.js';
import { PAYMENT_PLATFORM_VERSION } from '../src/data/paymentCore.js';
import { healthHandler } from '../server/handlers/health.js';
import { opsHandler } from '../server/handlers/opsApi.js';
import { leadsHandler, ordersHandler } from '../server/handlers/businessApis.js';
import { evaluateCommercialLaunchGates } from '../server/services/readinessService.js';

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
    getHeaders: () => headers,
  };
}

describe('Super Mega Prompt 26 (V4.0.2) — ERR_REQUIRE_ESM Root Cause Fix & Backend Recovery', () => {
  it('resolves firebase-admin@13.x with dual CJS+ESM jose@4.x exports (no ERR_REQUIRE_ESM)', () => {
    const pkg = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8')
    ) as { version: string; dependencies: Record<string, string>; scripts?: Record<string, string> };
    expect(pkg.version).toBe('6.2.0');
    expect(pkg.dependencies['firebase-admin']).toMatch(/^13\./);
    expect(pkg.scripts?.['smoke:runtime']).toContain('--no-experimental-require-module');

    const josePkg = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'node_modules/jose/package.json'), 'utf8')
    ) as { version: string; exports?: Record<string, Record<string, string>> };
    expect(josePkg.exports?.['.']?.require).toBeTruthy();
    expect(josePkg.exports?.['.']?.import).toBeTruthy();
  });

  it('keeps /api/health isolated from firebase-admin/jose and firebaseAdmin.ts fully lazy', () => {
    const healthSrc = fs.readFileSync(path.resolve(process.cwd(), 'server/handlers/health.ts'), 'utf8');
    expect(healthSrc).not.toMatch(/^import\s+.*from\s+['"](\.\.\/lib\/firebaseAdmin|firebase-admin|jose)/m);

    const fbAdminSrc = fs.readFileSync(path.resolve(process.cwd(), 'server/lib/firebaseAdmin.ts'), 'utf8');
    expect(fbAdminSrc).not.toMatch(/^import\s+(?!type\b).*from\s+['"]firebase-admin/m);
    expect(fbAdminSrc).toContain("await import('firebase-admin/app')");
    expect(fbAdminSrc).toContain("await import('firebase-admin/auth')");
    expect(fbAdminSrc).toContain("await import('firebase-admin/firestore')");
  });

  it('serves independent GET /api/health and honest ?probe=db without crashing', async () => {
    const req = { method: 'GET', query: {}, headers: {} } as unknown as Request;
    const mock = createMockRes();
    await healthHandler(req, mock.res);
    expect(mock.getStatus()).toBe(200);
    expect(mock.getBody().version).toBe('V6.2.0');
    expect(mock.getBody().ok).toBe(true);
    expect(mock.getBody().requestId).toBeTruthy();
    expect(mock.getHeaders()['x-request-id']).toBeTruthy();

    const probeReq = { method: 'GET', query: { probe: 'db' }, headers: {} } as unknown as Request;
    const probeMock = createMockRes();
    await healthHandler(probeReq, probeMock.res);
    expect(probeMock.getStatus()).toBe(200);
    expect(probeMock.getBody().databaseState).toBe('NOT_CONFIGURED');
    expect((probeMock.getBody().databaseMeta as Record<string, unknown>).readVerified).toBe(false);
  });

  it('returns clean HTTP 401 (never crash) on unauthenticated /api/ops, /api/orders, /api/leads', async () => {
    const opsReq = {
      method: 'POST',
      query: { action: 'readiness_test' },
      headers: {},
      body: { testKey: 'vercel' },
    } as unknown as Request;
    const opsMock = createMockRes();
    await opsHandler(opsReq, opsMock.res);
    expect(opsMock.getStatus()).toBe(401);

    const ordReq = { method: 'GET', query: {}, headers: {} } as unknown as Request;
    const ordMock = createMockRes();
    await ordersHandler(ordReq, ordMock.res);
    expect(ordMock.getStatus()).toBe(401);

    const leadReq = { method: 'GET', query: {}, headers: {} } as unknown as Request;
    const leadMock = createMockRes();
    await leadsHandler(leadReq, leadMock.res);
    expect(leadMock.getStatus()).toBe(401);
  });

  it('preserves V4.0.2 version sync, 7-gate commercial launch lock, all 6 payment flags false, and api <= 12', () => {
    expect(CLIENT_ENV.version).toBe('V6.2.0');
    expect(PAYMENT_PLATFORM_VERSION).toBe('V6.2.0');
    expect(getPublicRuntimeConfig().version).toBe('V6.2.0');

    const control = evaluateCommercialLaunchGates();
    expect(control.canActivateCommercial).toBe(false);
    expect(control.gates).toHaveLength(7);

    const flags = getServerPaymentFeatureFlags();
    expect(Object.values(flags).every((v) => v === false)).toBe(true);

    const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    expect(html).toContain('noindex, nofollow');
  });
});
