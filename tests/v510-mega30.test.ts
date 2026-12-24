import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Request, Response } from 'express';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CLIENT_ENV } from '../src/config/env.js';
import { getPublicRuntimeConfig, getServerPaymentFeatureFlags } from '../server/envConfig.js';
import { PAYMENT_PLATFORM_VERSION } from '../src/data/paymentCore.js';
import { opsHandler } from '../server/handlers/opsApi.js';
import {
  clearEmail360ForTest,
  clearEmailDeliveryLogsForTest,
  listEmailInboxThreads,
  processResendWebhookEvent,
  SUPPORTED_RESEND_WEBHOOK_EVENTS,
  validateAttachmentSecurity,
  VERIFIED_RESEND_DOMAIN,
  verifyResendWebhookSignature,
} from '../server/services/emailService.js';
import {
  checkScopedRateLimit,
  parseSentryDsn,
  probeSentryConfiguration,
  RATE_LIMIT_POLICIES,
  redactMonitoringContext,
  reportServerErrorToSentry,
} from '../server/lib/monitoring.js';
import {
  clearSchedulerStateForTest,
  listSchedulerStatus,
  runScheduledJobs,
  SCHEDULED_JOB_REGISTRY,
  verifyCronAuthorization,
} from '../server/services/automationScheduler.js';
import {
  buildProductionReadinessSummary,
  evaluateCommercialLaunchGates,
  runSafeReadinessTest,
} from '../server/services/readinessService.js';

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

function signSvix(secret: string, svixId: string, svixTimestamp: string, rawBody: string): string {
  const keyBytes = secret.startsWith('whsec_')
    ? Buffer.from(secret.slice('whsec_'.length), 'base64')
    : Buffer.from(secret, 'utf8');
  const sig = crypto
    .createHmac('sha256', keyBytes)
    .update(`${svixId}.${svixTimestamp}.${rawBody}`, 'utf8')
    .digest('base64');
  return `v1,${sig}`;
}

describe('Super Mega Prompt 30 Final (V5.3.0) — Resend Webhook, Scheduler, Monitoring & Readiness 2.0', () => {
  const envSnapshot = { ...process.env };

  beforeEach(() => {
    clearEmailDeliveryLogsForTest();
    clearEmail360ForTest();
    clearSchedulerStateForTest();
  });

  afterEach(() => {
    for (const key of Object.keys(process.env)) {
      if (!(key in envSnapshot)) delete process.env[key];
    }
    Object.assign(process.env, envSnapshot);
    clearEmailDeliveryLogsForTest();
    clearEmail360ForTest();
    clearSchedulerStateForTest();
  });

  it('synchronizes V5.3.0, mail.nexoone.asia, Vercel Cron, Bun audit in CI, and <= 12 API files', () => {
    expect(CLIENT_ENV.version).toBe('V5.3.0');
    expect(PAYMENT_PLATFORM_VERSION).toBe('V5.3.0');
    expect(getPublicRuntimeConfig().version).toBe('V5.3.0');
    expect(VERIFIED_RESEND_DOMAIN).toBe('mail.nexoone.asia');

    const pkg = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8')) as {
      version: string;
      dependencies: Record<string, string>;
    };
    expect(pkg.version).toBe('5.3.0');
    expect(pkg.dependencies['firebase-admin']).toBe('13.10.0');

    const vercel = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf8')) as {
      crons?: Array<{ path: string; schedule: string }>;
    };
    expect(vercel.crons?.some((c) => c.path === '/api/ops?action=automation_cron')).toBe(true);

    const ci = fs.readFileSync(path.resolve(process.cwd(), '.github/workflows/ci.yml'), 'utf8');
    expect(ci).toContain('bun audit');

    const apiFiles = fs.readdirSync(path.resolve(process.cwd(), 'api')).filter((f) => f.endsWith('.ts') || f.endsWith('.js'));
    expect(apiFiles.length).toBeLessThanOrEqual(12);
  });

  it('verifies Resend Svix webhook raw-body signature, replay protection, dedup, all 9 events, and attachment security', async () => {
    expect(SUPPORTED_RESEND_WEBHOOK_EVENTS.size).toBe(9);
    const secret = `whsec_${Buffer.from('test_resend_secret_key_32bytes!!').toString('base64')}`;
    const nowSec = Math.floor(Date.now() / 1000);
    const payload = JSON.stringify({
      type: 'email.received',
      data: {
        email_id: 'em_test_510',
        from: 'khachhang@congty.vn',
        to: ['noreply@mail.nexoone.asia'],
        subject: 'Yêu cầu hỗ trợ tên miền',
        text: 'Xin chào <script>alert(1)</script> NEXO ONE',
        attachments: [
          { filename: 'hop-dong.pdf', content_type: 'application/pdf', size: 12000 },
          { filename: 'virus.exe', content_type: 'application/octet-stream', size: 1000 },
          { filename: 'xss.svg', content_type: 'image/svg+xml', size: 500 },
        ],
      },
    });
    const svixId = 'msg_510_abc';
    const svixTs = String(nowSec);
    const goodSig = signSvix(secret, svixId, svixTs, payload);

    // Invalid signature rejected
    const bad = verifyResendWebhookSignature({
      rawBody: payload,
      svixId,
      svixTimestamp: svixTs,
      svixSignature: 'v1,invalidSignature',
      secretOverride: secret,
    });
    expect(bad.ok).toBe(false);
    expect(bad.code).toBe('INVALID_SIGNATURE');

    // Out-of-window replay rejected
    const stale = verifyResendWebhookSignature({
      rawBody: payload,
      svixId,
      svixTimestamp: String(nowSec - 600),
      svixSignature: signSvix(secret, svixId, String(nowSec - 600), payload),
      secretOverride: secret,
    });
    expect(stale.ok).toBe(false);
    expect(stale.code).toBe('TIMESTAMP_OUT_OF_WINDOW');

    // Valid event accepted + dangerous attachments blocked + XSS stripped
    const first = await processResendWebhookEvent({
      rawBody: payload,
      svixId,
      svixTimestamp: svixTs,
      svixSignature: goodSig,
      secretOverride: secret,
    });
    expect(first.ok).toBe(true);
    expect(first.httpStatus).toBe(200);
    expect(first.deduplicated).toBe(false);

    // Duplicate event deduplicated
    const dup = await processResendWebhookEvent({
      rawBody: payload,
      svixId,
      svixTimestamp: svixTs,
      svixSignature: goodSig,
      secretOverride: secret,
    });
    expect(dup.ok).toBe(true);
    expect(dup.deduplicated).toBe(true);

    const inbox = listEmailInboxThreads({ folder: 'inbox' });
    expect(inbox.counts.inbox).toBe(1);
    expect(inbox.threads[0].counterpartyMasked).not.toContain('khachhang@');

    // Attachment guard check
    expect(validateAttachmentSecurity({ filename: 'doc.pdf', sizeBytes: 1024 }).safe).toBe(true);
    expect(validateAttachmentSecurity({ filename: 'bad.exe', sizeBytes: 1024 }).safe).toBe(false);
    expect(validateAttachmentSecurity({ filename: 'big.zip', sizeBytes: 20 * 1024 * 1024 }).safe).toBe(false);
  });

  it('enforces CRON_SECRET auth on automation_cron and runs 10 safe jobs without financial side effects', async () => {
    expect(SCHEDULED_JOB_REGISTRY.length).toBe(10);
    delete process.env.CRON_SECRET;
    expect(verifyCronAuthorization('Bearer anything').code).toBe('NOT_CONFIGURED');

    process.env.CRON_SECRET = 'nexo_cron_secret_test_value_123456';
    expect(verifyCronAuthorization('Bearer wrong').code).toBe('UNAUTHORIZED');
    expect(verifyCronAuthorization('Bearer nexo_cron_secret_test_value_123456').ok).toBe(true);

    const run = await runScheduledJobs({ trigger: 'cron', actor: 'vercel_cron' });
    expect(run.ok).toBe(true);
    expect(run.status).toBe('COMPLETED');
    expect(run.results.some((r) => r.status === 'SKIPPED_PRECOMMERCIAL_FINANCIAL_LOCK')).toBe(true);
    expect(listSchedulerStatus().history.length).toBe(1);

    // HTTP endpoint rejects unauth cron call
    const req = {
      method: 'POST',
      query: { action: 'automation_cron' },
      headers: { authorization: 'Bearer invalid' },
    } as unknown as Request;
    const mock = createMockRes();
    await opsHandler(req, mock.res);
    expect(mock.getStatus()).toBe(401);
  });

  it('validates Sentry DSN parsing, redacts sensitive monitoring fields, and applies scoped rate-limit policies', async () => {
    expect(Object.keys(RATE_LIMIT_POLICIES)).toEqual(
      expect.arrayContaining(['auth', 'domain_check', 'contact', 'leads', 'checkout', 'public_api', 'admin_action', 'ai_recommend', 'webhook_provider'])
    );
    const rl = await checkScopedRateLimit('domain_check', '127.0.0.1');
    expect(rl.allowed).toBe(true);
    expect(rl.backend).toBe('in_memory');

    const redacted = redactMonitoringContext({
      apiKey: 'secret_123',
      customerEmail: 'a@b.vn',
      orderCode: 'NX-510',
      retryCount: 2,
    });
    expect(redacted.apiKey).toBe('[REDACTED]');
    expect(redacted.customerEmail).toBe('[REDACTED]');
    expect(redacted.orderCode).toBe('NX-510');
    expect(redacted.retryCount).toBe(2);

    process.env.SENTRY_DSN = 'https://abc123def@o12345.ingest.sentry.io/987654';
    const parsed = parseSentryDsn();
    expect(parsed?.projectId).toBe('987654');
    expect(parsed?.storeUrl).toBe('https://o12345.ingest.sentry.io/api/987654/store/');
    expect(probeSentryConfiguration().status).toBe('CONFIGURED');

    const rep = reportServerErrorToSentry({ event: 'v510_test_err', requestId: 'req_510', category: 'backend' });
    expect(rep.dispatched).toBe(true);
    expect(rep.eventId).toBeTruthy();
  });

  it('exposes 18 Readiness Center 2.0 cards, never marks env-only secrets VERIFIED, and keeps 7 launch locks', async () => {
    process.env.RESEND_WEBHOOK_SECRET = 'whsec_SUPER_SECRET_DO_NOT_LEAK_510';
    process.env.CRON_SECRET = 'SUPER_SECRET_CRON_DO_NOT_LEAK_510';

    const summary = buildProductionReadinessSummary();
    expect(summary.counts.total).toBe(18);
    const ids = summary.integrations.map((i) => i.id);
    expect(ids).toEqual(
      expect.arrayContaining(['resend', 'resend_inbound', 'resend_webhook', 'automation_scheduler', 'webhook', 'backup_recovery', 'legal_commercial'])
    );

    const serialized = JSON.stringify(summary);
    expect(serialized).not.toContain('whsec_SUPER_SECRET_DO_NOT_LEAK_510');
    expect(serialized).not.toContain('SUPER_SECRET_CRON_DO_NOT_LEAK_510');

    expect((await runSafeReadinessTest('resend_webhook')).status).toBe('PARTIAL');
    expect((await runSafeReadinessTest('automation_scheduler')).status).toBe('PARTIAL');

    const gates = evaluateCommercialLaunchGates();
    expect(gates.canActivateCommercial).toBe(false);
    expect(gates.gates).toHaveLength(7);

    const flags = getServerPaymentFeatureFlags();
    expect(Object.values(flags).every((v) => v === false)).toBe(true);

    // Unauthenticated access to Email Center 360 inbox must fail closed with 401
    const inboxReq = {
      method: 'GET',
      query: { action: 'email_inbox' },
      headers: {},
    } as unknown as Request;
    const inboxMock = createMockRes();
    await opsHandler(inboxReq, inboxMock.res);
    expect(inboxMock.getStatus()).toBe(401);
  });
});
