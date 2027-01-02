import fs from 'node:fs';
import path from 'node:path';
import type { Request, Response } from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CLIENT_ENV } from '../src/config/env.js';
import { getPublicRuntimeConfig, getServerBusinessMode } from '../server/envConfig.js';
import { PAYMENT_PLATFORM_VERSION } from '../src/data/paymentCore.js';
import {
  computePayOsSignature,
  OFFICIAL_PAYOS_VERIFICATION_SAMPLE,
  PayOsAdapter,
} from '../server/services/paymentProviders.js';
import { processVerifiedPaymentWebhook } from '../server/services/paymentService.js';
import { handlePaymentAction } from '../server/handlers/paymentApi.js';

const TEST_CHECKSUM_KEY = 'payos_v632_test_checksum_key_never_logged_9f3a2b';
const REAL_MERCHANT_ACCOUNT = '0987654321';

function buildOfficialSamplePayload(checksumKey: string) {
  const data = {
    orderCode: OFFICIAL_PAYOS_VERIFICATION_SAMPLE.orderCode,
    amount: OFFICIAL_PAYOS_VERIFICATION_SAMPLE.amount,
    description: OFFICIAL_PAYOS_VERIFICATION_SAMPLE.description,
    accountNumber: OFFICIAL_PAYOS_VERIFICATION_SAMPLE.accountNumber,
    reference: 'TF230204212323',
    transactionDateTime: '2023-02-04 18:25:00',
    currency: OFFICIAL_PAYOS_VERIFICATION_SAMPLE.currency,
    paymentLinkId: '124c33293c43417ab7879e14c8d9eb18',
    code: OFFICIAL_PAYOS_VERIFICATION_SAMPLE.code,
    desc: 'Thành công',
    counterAccountBankId: '',
    counterAccountBankName: '',
    counterAccountName: '',
    counterAccountNumber: '',
    virtualAccountName: '',
    virtualAccountNumber: '',
  };
  const signature = computePayOsSignature(data, checksumKey);
  return {
    code: '00',
    desc: 'success',
    success: true,
    data,
    signature,
  };
}

function createMockRes() {
  const state: { statusCode: number; body: unknown; headers: Record<string, string> } = {
    statusCode: 0,
    body: null,
    headers: {},
  };
  const res = {
    setHeader: vi.fn((k: string, v: string) => {
      state.headers[k] = v;
    }),
    status: vi.fn((code: number) => {
      state.statusCode = code;
      return res;
    }),
    json: vi.fn((payload: unknown) => {
      state.body = payload;
      return res;
    }),
  } as unknown as Response;
  return { res, state };
}

describe('NEXO ONE ASIA V6.3.2 — PayOS Webhook Registration Probe Fix', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('accepts legitimate signed official PayOS confirm-webhook probe in LIVE mode even when real merchant account differs, with HTTP 200 and zero financial side effects', async () => {
    vi.stubEnv('PAYOS_CLIENT_ID', 'test_client_id');
    vi.stubEnv('PAYOS_API_KEY', 'test_api_key');
    vi.stubEnv('PAYOS_CHECKSUM_KEY', TEST_CHECKSUM_KEY);
    vi.stubEnv('PAYOS_MERCHANT_ACCOUNT_NUMBER', REAL_MERCHANT_ACCOUNT);

    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const payload = buildOfficialSamplePayload(TEST_CHECKSUM_KEY);
    const rawBody = JSON.stringify(payload);

    // Direct adapter check
    const adapterRes = new PayOsAdapter().verifyWebhook({
      rawBody,
      payload,
      signature: payload.signature,
      expectedMerchantAccountNumber: REAL_MERCHANT_ACCOUNT,
      expectedEnvironment: 'live',
    });
    expect(adapterRes.valid).toBe(true);
    expect(adapterRes.code).toBe('OK');
    expect(adapterRes.isVerificationProbe).toBe(true);
    expect(adapterRes.paid).toBe(false);

    // Full HTTP handler check (must return HTTP 200 with zero DB calls)
    const req = {
      method: 'POST',
      query: { action: 'payment_webhook', provider: 'payos', env: 'live' },
      headers: { 'content-type': 'application/json' },
      body: payload,
      rawBody: Buffer.from(rawBody, 'utf8'),
    } as unknown as Request;
    const { res, state } = createMockRes();
    const handled = await handlePaymentAction('payment_webhook', req, res, 'req_v632_probe');
    expect(handled).toBe(true);
    expect(state.statusCode).toBe(200);
    expect(state.body).toMatchObject({
      ok: true,
      data: {
        accepted: true,
        verificationProbe: true,
        duplicate: false,
        providerId: 'PAYOS',
      },
    });

    // Ensure secret checksum key & raw signature are NEVER logged
    const logged = logSpy.mock.calls.map((c) => JSON.stringify(c)).join('\n');
    expect(logged).toContain('payos_webhook_verification_probe_accepted');
    expect(logged).not.toContain(TEST_CHECKSUM_KEY);
    expect(logged).not.toContain(payload.signature);
    expect(logged).not.toContain(REAL_MERCHANT_ACCOUNT);
  });

  it('rejects forged signature on official verification probe with 401 INVALID_SIGNATURE and zero secret logging', async () => {
    vi.stubEnv('PAYOS_CHECKSUM_KEY', TEST_CHECKSUM_KEY);
    vi.stubEnv('PAYOS_MERCHANT_ACCOUNT_NUMBER', REAL_MERCHANT_ACCOUNT);

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const forged = {
      ...buildOfficialSamplePayload('wrong_checksum_key_attacker'),
    };
    const rawBody = JSON.stringify(forged);

    await expect(
      processVerifiedPaymentWebhook({
        expectedProvider: 'PAYOS',
        rawBody,
        signatureHeader: forged.signature,
        timestampHeader: null,
        idempotencyKey: null,
        environment: 'live',
        correlationId: 'req_v632_forged',
      }),
    ).rejects.toMatchObject({
      status: 401,
      code: 'INVALID_SIGNATURE',
    });

    const logged = warnSpy.mock.calls.map((c) => JSON.stringify(c)).join('\n');
    expect(logged).toContain('INVALID_SIGNATURE');
    expect(logged).not.toContain(TEST_CHECKSUM_KEY);
    expect(logged).not.toContain(forged.signature);
    expect(logged).not.toContain(REAL_MERCHANT_ACCOUNT);
  });

  it('rejects signed non-probe transaction claiming sample accountNumber=12345678 or mismatched real merchant account with 401 MERCHANT_MISMATCH', async () => {
    vi.stubEnv('PAYOS_CHECKSUM_KEY', TEST_CHECKSUM_KEY);
    vi.stubEnv('PAYOS_MERCHANT_ACCOUNT_NUMBER', REAL_MERCHANT_ACCOUNT);

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    // Case A: Tampered amount on orderCode=123 / VQRIO123 / 12345678 must NOT bypass merchant check
    const tamperedProbeData = {
      orderCode: 123,
      amount: 500000,
      description: 'VQRIO123',
      accountNumber: '12345678',
      currency: 'VND',
      code: '00',
    };
    const tamperedSig = computePayOsSignature(tamperedProbeData, TEST_CHECKSUM_KEY);
    await expect(
      processVerifiedPaymentWebhook({
        expectedProvider: 'PAYOS',
        rawBody: JSON.stringify({ data: tamperedProbeData, signature: tamperedSig }),
        signatureHeader: tamperedSig,
        timestampHeader: null,
        idempotencyKey: null,
        environment: 'live',
        correlationId: 'req_v632_tampered_probe',
      }),
    ).rejects.toMatchObject({
      status: 401,
      code: 'MERCHANT_MISMATCH',
    });

    // Case B: Real transaction with wrong merchant accountNumber
    const realData = {
      orderCode: 99887766,
      amount: 1200000,
      description: 'NEXO ORDER 99887766',
      accountNumber: '1111222233',
      currency: 'VND',
      paymentLinkId: 'plink_real_test',
      code: '00',
    };
    const realSig = computePayOsSignature(realData, TEST_CHECKSUM_KEY);
    await expect(
      processVerifiedPaymentWebhook({
        expectedProvider: 'PAYOS',
        rawBody: JSON.stringify({ data: realData, signature: realSig }),
        signatureHeader: realSig,
        timestampHeader: null,
        idempotencyKey: null,
        environment: 'live',
        correlationId: 'req_v632_wrong_merchant',
      }),
    ).rejects.toMatchObject({
      status: 401,
      code: 'MERCHANT_MISMATCH',
    });

    // Case C: Real transaction with matching merchant passes verification (not a probe, paid=true)
    const matchingData = { ...realData, accountNumber: REAL_MERCHANT_ACCOUNT };
    const matchingSig = computePayOsSignature(matchingData, TEST_CHECKSUM_KEY);
    const okRes = new PayOsAdapter().verifyWebhook({
      rawBody: JSON.stringify({ data: matchingData, signature: matchingSig }),
      payload: { data: matchingData, signature: matchingSig },
      signature: matchingSig,
      expectedMerchantAccountNumber: REAL_MERCHANT_ACCOUNT,
      expectedEnvironment: 'live',
    });
    expect(okRes.valid).toBe(true);
    expect(okRes.isVerificationProbe).toBe(false);
    expect(okRes.paid).toBe(true);
    expect(okRes.providerPaymentLinkId).toBe('plink_real_test');
    expect(okRes.amount).toBe(1200000);
    expect(okRes.currency).toBe('VND');

    const logged = warnSpy.mock.calls.map((c) => JSON.stringify(c)).join('\n');
    expect(logged).toContain('MERCHANT_MISMATCH');
    expect(logged).not.toContain(TEST_CHECKSUM_KEY);
    expect(logged).not.toContain(REAL_MERCHANT_ACCOUNT);
  });

  it('distinguishes INVALID_PAYLOAD for missing/invalid data object and malformed JSON without leaking secrets', async () => {
    vi.stubEnv('PAYOS_CHECKSUM_KEY', TEST_CHECKSUM_KEY);
    vi.stubEnv('PAYOS_MERCHANT_ACCOUNT_NUMBER', REAL_MERCHANT_ACCOUNT);
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    await expect(
      processVerifiedPaymentWebhook({
        expectedProvider: 'PAYOS',
        rawBody: JSON.stringify({ data: 'not-an-object', signature: 'a'.repeat(64) }),
        signatureHeader: 'a'.repeat(64),
        timestampHeader: null,
        idempotencyKey: null,
        environment: 'live',
        correlationId: 'req_v632_bad_payload',
      }),
    ).rejects.toMatchObject({
      status: 400,
      code: 'INVALID_PAYLOAD',
    });

    await expect(
      processVerifiedPaymentWebhook({
        expectedProvider: 'PAYOS',
        rawBody: JSON.stringify(['not', 'an', 'object']),
        signatureHeader: null,
        timestampHeader: null,
        idempotencyKey: null,
        environment: 'live',
        correlationId: 'req_v632_array_payload',
      }),
    ).rejects.toMatchObject({
      status: 400,
      code: 'INVALID_PAYLOAD',
    });
  });

  it('syncs V6.3.2 version and preserves api=12/12, precommercial locks, and OIDC V6.3.1 fixes', () => {
    const pkg = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf8')) as { version: string };
    expect(pkg.version).toBe('6.3.2');
    expect(CLIENT_ENV.version).toBe('V6.3.2');
    expect(PAYMENT_PLATFORM_VERSION).toBe('V6.3.2');
    const pub = getPublicRuntimeConfig();
    expect(pub.version).toBe('V6.3.2');
    expect(getServerBusinessMode()).toBe('precommercial');
    expect(pub.allowSeoIndexing).toBe(false);
    expect(pub.paymentFeatureFlags.PAYMENT_ENABLED).toBe(false);
    expect(pub.paymentFeatureFlags.LIVE_PAYMENT_ENABLED).toBe(false);
    expect(pub.paymentFeatureFlags.PAYMENT_SANDBOX_ENABLED).toBe(false);
    expect(pub.paymentFeatureFlags.AUTO_REFUND_ENABLED).toBe(false);
    expect(pub.paymentFeatureFlags.REAL_PAYOUT_ENABLED).toBe(false);
    expect(pub.paymentFeatureFlags.AUTO_SETTLEMENT_ENABLED).toBe(false);

    const oidcSrc = fs.readFileSync(path.resolve('server/lib/firebaseOidc.ts'), 'utf8');
    expect(oidcSrc).toContain('plain_object_compat');
    expect(oidcSrc).toContain('normalizeRequestHeadersForGax');
  });

  it('defaults unified PayOS webhook URL (without &env=live) to live mode in production with no Firebase session or custom headers', async () => {
    vi.stubEnv('APP_ENV', 'production');
    vi.stubEnv('PAYOS_CLIENT_ID', 'test_client_id');
    vi.stubEnv('PAYOS_API_KEY', 'test_api_key');
    vi.stubEnv('PAYOS_CHECKSUM_KEY', TEST_CHECKSUM_KEY);
    vi.stubEnv('PAYOS_MERCHANT_ACCOUNT_NUMBER', REAL_MERCHANT_ACCOUNT);
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    // 1. Official PayOS registration probe WITHOUT Authorization or x-nexo-* headers and WITHOUT &env=live
    const samplePayload = buildOfficialSamplePayload(TEST_CHECKSUM_KEY);
    const probeReq = {
      method: 'POST',
      query: { action: 'payment_webhook', provider: 'payos' },
      headers: { 'content-type': 'application/json' },
      body: samplePayload,
      rawBody: JSON.stringify(samplePayload),
    } as unknown as Request;
    const { res, state } = createMockRes();
    const handled = await handlePaymentAction('payment_webhook', probeReq, res, 'req_v632_unified_probe');
    expect(handled).toBe(true);
    expect(state.statusCode).toBe(200);
    expect(state.body).toMatchObject({
      ok: true,
      data: { accepted: true, verificationProbe: true, providerId: 'PAYOS' },
    });

    // 2. Non-probe transaction WITHOUT &env=live in production MUST resolve to live mode and enforce merchant match
    const realWrongAcct = {
      orderCode: 44556677,
      amount: 250000,
      description: 'NEXO LIVE CHECK',
      accountNumber: '7777666655',
      currency: 'VND',
      code: '00',
    };
    const sig = computePayOsSignature(realWrongAcct, TEST_CHECKSUM_KEY);
    const liveReq = {
      method: 'POST',
      query: { action: 'payment_webhook', provider: 'payos' },
      headers: { 'content-type': 'application/json' },
      body: { data: realWrongAcct, signature: sig },
      rawBody: JSON.stringify({ data: realWrongAcct, signature: sig }),
    } as unknown as Request;
    const { res: res2 } = createMockRes();
    await expect(
      handlePaymentAction('payment_webhook', liveReq, res2, 'req_v632_unified_live_mismatch'),
    ).rejects.toMatchObject({
      status: 401,
      code: 'MERCHANT_MISMATCH',
    });
    const warnOutput = warnSpy.mock.calls.map((c) => String(c[0])).join('\n');
    expect(warnOutput).toContain('"environment":"live"');
    expect(warnOutput).not.toContain(TEST_CHECKSUM_KEY);
    expect(warnOutput).not.toContain(sig);

    // 3. Verify unified webhook URL across System Setup and release docs (no stale &env=live)
    const unifiedUrl = 'https://nexoone.asia/api/ops?action=payment_webhook&provider=payos';
    for (const rel of [
      'src/pages/admin/AdminSystemSetupPage.tsx',
      'server/services/readinessService.ts',
      'docs/DEPLOYMENT_GUIDE.md',
      'PRODUCTION_READINESS.md',
    ]) {
      const text = fs.readFileSync(path.resolve(rel), 'utf8');
      expect(text).toContain(unifiedUrl);
      expect(text).not.toContain(`${unifiedUrl}&env=live`);
    }
  });
});
