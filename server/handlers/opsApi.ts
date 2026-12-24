import type { Request, Response } from 'express';
import { applyApiSecurityHeaders, checkRateLimit, getClientIp, parseJsonBody } from '../httpUtils.js';
import { requireAuth, resolveActor } from '../lib/auth.js';
import { isGlobalAdminActor, rejectSpoofedRoleClaim } from '../lib/authorization.js';
import { AppError, getRequestId, sendError, sendSuccess } from '../lib/errors.js';
import { ensureFirebaseAdminInitialized } from '../lib/firebaseAdmin.js';
import { hasPermission } from '../lib/permissions.js';
import { parseDocIdParam } from '../lib/validation.js';
import {
  EMAIL_DNS_REQUIREMENTS,
  EMAIL_TEMPLATE_REGISTRY,
  getEmailProviderConfig,
  getEmailTemplateByKey,
  listEmailDeliveryLogs,
  renderEmailTemplate,
  type EmailTemplateKey,
} from '../services/emailService.js';
import {
  buildProductionReadinessSummary,
  runSafeReadinessTest,
  type SafeTestKey,
} from '../services/readinessService.js';
import {
  AUTOMATION_WORKFLOW_TEMPLATES_20,
  getServerExecutiveKpis,
  listAutomationState,
  processAutomationEventBatch,
  replayDeadLetterEvent,
  saveAutomationRule,
  verifyReferralCodeFromServer,
} from '../services/opsService.js';
import { handlePaymentAction } from './paymentApi.js';

const ALLOWED_SAFE_TEST_KEYS = new Set<SafeTestKey>([
  'vercel',
  'firebase_admin',
  'firestore_named_db',
  'firebase_auth',
  'payos',
  'webhook',
  'resend',
  'dns_https',
  'sentry',
  'upstash',
  'einvoice',
  'domain_registrar',
  'backup_recovery',
  'legal_commercial',
  'facebook_oauth',
]);

export async function opsHandler(req: Request, res: Response): Promise<void> {
  applyApiSecurityHeaders(res);
  const requestId = getRequestId(req);
  const action = typeof req.query?.action === 'string' ? req.query.action.trim().toLowerCase() : '';

  try {
    if (action === 'kpis') {
      if (req.method !== 'GET') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
      const actor = await requireAuth(req);
      const orgId = typeof req.query?.organizationId === 'string' ? req.query.organizationId : null;
      const startDate = typeof req.query?.startDate === 'string' ? req.query.startDate : null;
      const endDate = typeof req.query?.endDate === 'string' ? req.query.endDate : null;
      const timezone = typeof req.query?.timezone === 'string' ? req.query.timezone : 'Asia/Ho_Chi_Minh';
      const summary = await getServerExecutiveKpis(actor, orgId, { startDate, endDate, timezone });
      sendSuccess(res, 200, summary, requestId);
      return;
    }

    if (action === 'verify_referral') {
      if (req.method !== 'GET') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
      const ip = getClientIp(req);
      const rl = checkRateLimit(`verify_referral:${ip}`, 30, 60_000);
      if (!rl.allowed) {
        res.setHeader('Retry-After', String(rl.resetInSec));
        throw new AppError(
          429,
          'RATE_LIMITED',
          `Bạn kiểm tra mã giới thiệu quá nhanh. Vui lòng thử lại sau ${rl.resetInSec} giây.`
        );
      }
      const rawCode = typeof req.query?.code === 'string' ? req.query.code : '';
      const actor = await resolveActor(req);
      const result = await verifyReferralCodeFromServer(rawCode, {
        uid: actor.uid,
        email: actor.email,
        isAuthenticated: actor.isAuthenticated,
      });
      sendSuccess(res, 200, result, requestId);
      return;
    }

    if (action === 'automation_templates') {
      if (req.method !== 'GET') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
      sendSuccess(
        res,
        200,
        {
          templates: AUTOMATION_WORKFLOW_TEMPLATES_20,
          schedulerStatus: 'not_configured',
          count: AUTOMATION_WORKFLOW_TEMPLATES_20.length,
        },
        requestId
      );
      return;
    }

    if (action === 'automation') {
      const actor = await requireAuth(req);
      if (req.method === 'GET') {
        const state = await listAutomationState(actor);
        sendSuccess(res, 200, state, requestId);
        return;
      }
      if (req.method === 'POST' || req.method === 'PATCH') {
        const body = parseJsonBody(req);
        rejectSpoofedRoleClaim(body);
        const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
        const enabled = Boolean(body.enabled);
        const note = typeof body.note === 'string' ? body.note : undefined;
        const saved = await saveAutomationRule(actor, { code, enabled, note });
        sendSuccess(res, 200, saved, requestId);
        return;
      }
      throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    }

    if (action === 'automation_run') {
      if (req.method !== 'POST') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
      const actor = await requireAuth(req);
      const body = parseJsonBody(req);
      rejectSpoofedRoleClaim(body);
      const batchSize = typeof body.batchSize === 'number' ? body.batchSize : 10;
      const result = await processAutomationEventBatch(actor, batchSize);
      sendSuccess(res, 200, result, requestId);
      return;
    }

    if (action === 'automation_replay') {
      if (req.method !== 'POST') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
      const actor = await requireAuth(req);
      const body = parseJsonBody(req);
      rejectSpoofedRoleClaim(body);
      const eventId = parseDocIdParam(body.eventId);
      if (!eventId) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu hoặc sai định dạng eventId cần replay.');
      }
      const result = await replayDeadLetterEvent(actor, eventId);
      sendSuccess(res, 200, result, requestId);
      return;
    }

    if (action === 'email_templates') {
      if (req.method !== 'GET') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
      const emailCfg = getEmailProviderConfig();
      sendSuccess(
        res,
        200,
        {
          provider: emailCfg.provider,
          configured: emailCfg.configured,
          fromDomain: emailCfg.fromDomain,
          maxRetryAttempts: emailCfg.maxRetryAttempts,
          templates: EMAIL_TEMPLATE_REGISTRY,
          dnsRequirements: EMAIL_DNS_REQUIREMENTS,
          count: EMAIL_TEMPLATE_REGISTRY.length,
        },
        requestId
      );
      return;
    }

    if (action === 'email_logs') {
      if (req.method !== 'GET') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
      const actor = await requireAuth(req);
      if (!isGlobalAdminActor(actor) && !hasPermission(actor.role, 'audit:read')) {
        throw new AppError(403, 'FORBIDDEN', 'Chỉ quản trị viên mới được xem nhật ký email.');
      }
      const limit = Number(req.query?.limit ?? 50);
      sendSuccess(
        res,
        200,
        {
          logs: listEmailDeliveryLogs(limit),
          provider: getEmailProviderConfig().provider,
          configured: getEmailProviderConfig().configured,
        },
        requestId
      );
      return;
    }

    if (action === 'email_preview') {
      if (req.method !== 'POST') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
      const actor = await requireAuth(req);
      if (!isGlobalAdminActor(actor) && !hasPermission(actor.role, 'audit:read')) {
        throw new AppError(403, 'FORBIDDEN', 'Chỉ quản trị viên mới được xem trước mẫu email.');
      }
      const body = parseJsonBody(req);
      rejectSpoofedRoleClaim(body);
      const rawKey = typeof body.templateKey === 'string' ? body.templateKey.trim() : '';
      if (!getEmailTemplateByKey(rawKey)) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Mã mẫu email không hợp lệ.');
      }
      const rawVars =
        body.variables && typeof body.variables === 'object' && !Array.isArray(body.variables)
          ? (body.variables as Record<string, unknown>)
          : {};
      const variables: Record<string, string> = {};
      for (const [k, v] of Object.entries(rawVars)) {
        if (typeof v === 'string' || typeof v === 'number') {
          variables[k] = String(v);
        }
      }
      const locale = body.locale === 'en' ? 'en' : 'vi';
      sendSuccess(res, 200, renderEmailTemplate(rawKey as EmailTemplateKey, variables, locale), requestId);
      return;
    }

    if (action === 'readiness_summary') {
      if (req.method !== 'GET') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
      const actor = await requireAuth(req);
      if (!isGlobalAdminActor(actor) && !hasPermission(actor.role, 'audit:read')) {
        throw new AppError(403, 'FORBIDDEN', 'Chỉ quản trị viên mới được truy cập trung tâm sẵn sàng sản xuất.');
      }
      sendSuccess(res, 200, buildProductionReadinessSummary(), requestId);
      return;
    }

    if (action === 'readiness_test') {
      if (req.method !== 'POST') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
      const actor = await requireAuth(req);
      if (!isGlobalAdminActor(actor) && !hasPermission(actor.role, 'audit:read')) {
        throw new AppError(403, 'FORBIDDEN', 'Chỉ quản trị viên mới được chạy kiểm tra kết nối an toàn.');
      }
      const body = parseJsonBody(req);
      rejectSpoofedRoleClaim(body);
      const rawKey = typeof body.testKey === 'string' ? body.testKey.trim().toLowerCase() : '';
      if (!ALLOWED_SAFE_TEST_KEYS.has(rawKey as SafeTestKey)) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Mã kiểm tra kết nối (testKey) không hợp lệ.');
      }
      const result = await runSafeReadinessTest(rawKey as SafeTestKey);
      sendSuccess(res, 200, result, requestId);
      return;
    }

    await ensureFirebaseAdminInitialized();
    if (await handlePaymentAction(action, req, res, requestId)) {
      return;
    }

    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Thiếu hoặc sai tham số action (hỗ trợ: kpis, verify_referral, automation, automation_templates, automation_run, automation_replay, email_templates, email_logs, email_preview, readiness_summary, readiness_test).'
    );
  } catch (err) {
    sendError(res, err, requestId);
  }
}
