import type { Request, Response } from 'express';
import { applyApiSecurityHeaders, checkRateLimit, getClientIp, parseJsonBody } from '../httpUtils.js';
import { requireAuth, resolveActor } from '../lib/auth.js';
import { isGlobalAdminActor, rejectSpoofedRoleClaim } from '../lib/authorization.js';
import { AppError, getRequestId, sendError, sendSuccess } from '../lib/errors.js';
import { ensureFirebaseAdminInitialized } from '../lib/firebaseAdmin.js';
import { hasPermission, MODULE_PERMISSION_MATRIX } from '../lib/permissions.js';
import { parseDocIdParam } from '../lib/validation.js';
import { checkScopedRateLimit } from '../lib/monitoring.js';
import {
  EMAIL_DNS_REQUIREMENTS,
  EMAIL_TEMPLATE_REGISTRY,
  getEmailProviderConfig,
  getEmailTemplateByKey,
  getEmailThreadDetail,
  listEmailDeliveryLogs,
  listEmailInboxThreads,
  processResendWebhookEvent,
  renderEmailTemplate,
  replyToEmailThread,
  updateEmailThreadMeta,
  VERIFIED_RESEND_DOMAIN,
  type EmailFolder,
  type EmailTemplateKey,
} from '../services/emailService.js';
import {
  listSchedulerStatus,
  runScheduledJobs,
  verifyCronAuthorization,
  type ScheduledJobCode,
} from '../services/automationScheduler.js';
import {
  buildProductionReadinessSummary,
  CONTROLLED_LAUNCH_STEPS,
  getCommercialApprovalHistory,
  recordCommercialApprovalDecision,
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
  'resend_inbound',
  'resend_webhook',
  'dns_https',
  'sentry',
  'upstash',
  'automation_scheduler',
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
      const sched = listSchedulerStatus();
      sendSuccess(
        res,
        200,
        {
          templates: AUTOMATION_WORKFLOW_TEMPLATES_20,
          schedulerStatus: sched.cronSecretConfigured ? 'configured_unverified' : 'not_configured',
          schedule: sched.schedule,
          jobCount: sched.jobCount,
          count: AUTOMATION_WORKFLOW_TEMPLATES_20.length,
        },
        requestId
      );
      return;
    }

    if (action === 'automation_scheduler') {
      if (req.method === 'GET') {
        const actor = await requireAuth(req);
        if (!isGlobalAdminActor(actor) && !hasPermission(actor.role, 'audit:read')) {
          throw new AppError(403, 'FORBIDDEN', 'Chỉ quản trị viên mới được xem trạng thái scheduler.');
        }
        sendSuccess(res, 200, listSchedulerStatus(), requestId);
        return;
      }
      if (req.method === 'POST') {
        const actor = await requireAuth(req);
        if (!isGlobalAdminActor(actor)) {
          throw new AppError(403, 'FORBIDDEN', 'Chỉ Super Admin / Admin mới được chạy scheduler thủ công.');
        }
        const body = parseJsonBody(req);
        rejectSpoofedRoleClaim(body);
        const jobCode = typeof body.jobCode === 'string' && body.jobCode.trim()
          ? (body.jobCode.trim() as ScheduledJobCode)
          : undefined;
        const result = await runScheduledJobs({
          trigger: 'manual_admin',
          actor: actor.email || actor.uid,
          jobCode,
          dryRun: Boolean(body.dryRun),
        });
        sendSuccess(res, 200, result, requestId);
        return;
      }
      throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    }

    if (action === 'automation_cron') {
      if (req.method !== 'GET' && req.method !== 'POST') {
        throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
      }
      const auth = verifyCronAuthorization(
        typeof req.headers.authorization === 'string' ? req.headers.authorization : undefined
      );
      if (!auth.ok) {
        throw new AppError(
          auth.code === 'NOT_CONFIGURED' ? 503 : 401,
          auth.code === 'NOT_CONFIGURED' ? 'SECRET_NOT_CONFIGURED' : 'UNAUTHENTICATED',
          auth.code === 'NOT_CONFIGURED'
            ? 'Chưa cấu hình CRON_SECRET trên máy chủ.'
            : 'Xác thực Cron Bearer token không hợp lệ.'
        );
      }
      const result = await runScheduledJobs({
        trigger: 'cron',
        actor: 'vercel_cron',
      });
      sendSuccess(res, 200, result, requestId);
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
          verifiedDomain: VERIFIED_RESEND_DOMAIN,
          maxRetryAttempts: emailCfg.maxRetryAttempts,
          templates: EMAIL_TEMPLATE_REGISTRY,
          dnsRequirements: EMAIL_DNS_REQUIREMENTS,
          count: EMAIL_TEMPLATE_REGISTRY.length,
        },
        requestId
      );
      return;
    }

    if (action === 'email_webhook') {
      if (req.method !== 'POST') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
      const provider = typeof req.query?.provider === 'string' ? req.query.provider.trim().toLowerCase() : '';
      if (provider !== 'resend') {
        throw new AppError(400, 'VALIDATION_ERROR', 'Provider webhook chưa được hỗ trợ (dùng provider=resend).');
      }
      const rl = await checkScopedRateLimit('webhook_provider', `resend:${getClientIp(req)}`);
      if (!rl.allowed) {
        res.setHeader('Retry-After', String(rl.resetInSec));
        throw new AppError(429, 'RATE_LIMITED', 'Quá nhiều yêu cầu webhook Resend.');
      }
      const rawBody =
        typeof (req as unknown as { rawBody?: unknown }).rawBody === 'string' ||
        Buffer.isBuffer((req as unknown as { rawBody?: unknown }).rawBody)
          ? (req as unknown as { rawBody: string | Buffer }).rawBody
          : typeof req.body === 'string'
            ? req.body
            : JSON.stringify(req.body || {});
      const outcome = await processResendWebhookEvent({
        rawBody,
        svixId: typeof req.headers['svix-id'] === 'string' ? req.headers['svix-id'] : undefined,
        svixTimestamp: typeof req.headers['svix-timestamp'] === 'string' ? req.headers['svix-timestamp'] : undefined,
        svixSignature: typeof req.headers['svix-signature'] === 'string' ? req.headers['svix-signature'] : undefined,
      });
      if (!outcome.ok) {
        const mappedCode =
          outcome.code === 'WEBHOOK_SECRET_NOT_CONFIGURED'
            ? 'SECRET_NOT_CONFIGURED'
            : outcome.code === 'MISSING_SIGNATURE_HEADERS'
              ? 'MISSING_SIGNATURE'
              : outcome.code === 'TIMESTAMP_OUT_OF_WINDOW'
                ? 'TIMESTAMP_OUT_OF_WINDOW'
                : outcome.code === 'INVALID_SIGNATURE'
                  ? 'INVALID_SIGNATURE'
                  : outcome.code === 'INVALID_JSON'
                    ? 'INVALID_PAYLOAD'
                    : 'INVALID_EVENT_PAYLOAD';
        throw new AppError(outcome.httpStatus, mappedCode, outcome.message);
      }
      sendSuccess(res, outcome.httpStatus, outcome, requestId);
      return;
    }

    if (action === 'email_inbox') {
      if (req.method !== 'GET') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
      const actor = await requireAuth(req);
      if (!isGlobalAdminActor(actor) && !hasPermission(actor.role, 'audit:read')) {
        throw new AppError(403, 'FORBIDDEN', 'Chỉ quản trị viên mới được truy cập hộp thư Email Center 360.');
      }
      const rawFolder = typeof req.query?.folder === 'string' ? req.query.folder.trim().toLowerCase() : 'all';
      const folder: EmailFolder | 'all' =
        rawFolder === 'inbox' || rawFolder === 'sent' || rawFolder === 'failed' || rawFolder === 'archived'
          ? rawFolder
          : 'all';
      const query = typeof req.query?.q === 'string' ? req.query.q : '';
      const limit = Number(req.query?.limit ?? 50);
      sendSuccess(res, 200, listEmailInboxThreads({ folder, query, limit }), requestId);
      return;
    }

    if (action === 'email_inbound_detail') {
      if (req.method !== 'GET') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
      const actor = await requireAuth(req);
      if (!isGlobalAdminActor(actor) && !hasPermission(actor.role, 'audit:read')) {
        throw new AppError(403, 'FORBIDDEN', 'Chỉ quản trị viên mới được xem nội dung email.');
      }
      const id = typeof req.query?.id === 'string' ? req.query.id.trim() : '';
      const detail = id ? getEmailThreadDetail(id) : null;
      if (!detail) {
        throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy luồng hội thoại email.');
      }
      sendSuccess(res, 200, detail, requestId);
      return;
    }

    if (action === 'email_status') {
      if (req.method !== 'PATCH') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
      const actor = await requireAuth(req);
      if (!isGlobalAdminActor(actor)) {
        throw new AppError(403, 'FORBIDDEN', 'Chỉ quản trị viên mới được cập nhật trạng thái hội thoại email.');
      }
      const body = parseJsonBody(req);
      rejectSpoofedRoleClaim(body);
      const threadId = typeof body.threadId === 'string' ? body.threadId.trim() : '';
      const rawFolder = typeof body.folder === 'string' ? body.folder.trim().toLowerCase() : undefined;
      const folder: EmailFolder | undefined =
        rawFolder === 'inbox' || rawFolder === 'sent' || rawFolder === 'failed' || rawFolder === 'archived'
          ? rawFolder
          : undefined;
      const updated = updateEmailThreadMeta(threadId, {
        folder,
        unread: typeof body.unread === 'boolean' ? body.unread : undefined,
        customerId: typeof body.customerId === 'string' ? body.customerId : body.customerId === null ? null : undefined,
        ticketId: typeof body.ticketId === 'string' ? body.ticketId : body.ticketId === null ? null : undefined,
      });
      if (!updated) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy luồng hội thoại email.');
      sendSuccess(res, 200, updated, requestId);
      return;
    }

    if (action === 'email_reply') {
      if (req.method !== 'POST') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
      const actor = await requireAuth(req);
      if (!isGlobalAdminActor(actor)) {
        throw new AppError(403, 'FORBIDDEN', 'Chỉ quản trị viên mới được gửi phản hồi email.');
      }
      const body = parseJsonBody(req);
      rejectSpoofedRoleClaim(body);
      const threadId = typeof body.threadId === 'string' ? body.threadId.trim() : '';
      const bodyText = typeof body.bodyText === 'string' ? body.bodyText : '';
      const result = await replyToEmailThread({
        threadId,
        bodyText,
        actorEmail: actor.email || actor.uid,
      });
      if (!result.ok) {
        const isNotConfigured = result.status === 'NOT_CONFIGURED';
        const isNotFound = result.reason.includes('Không tìm thấy');
        throw new AppError(
          isNotConfigured ? 503 : isNotFound ? 404 : 400,
          isNotConfigured ? 'PROVIDER_NOT_CONFIGURED' : isNotFound ? 'NOT_FOUND' : 'VALIDATION_ERROR',
          result.reason
        );
      }
      sendSuccess(res, 200, result, requestId);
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
      const includeWriteProbe = body.includeWriteProbe === true;
      const result = await runSafeReadinessTest(rawKey as SafeTestKey, { includeWriteProbe });
      sendSuccess(res, 200, result, requestId);
      return;
    }

    if (action === 'commercial_approval') {
      const actor = await requireAuth(req);
      if (req.method === 'GET') {
        if (!isGlobalAdminActor(actor) && !hasPermission(actor.role, 'audit:read')) {
          throw new AppError(403, 'FORBIDDEN', 'Chỉ quản trị viên mới được xem lịch sử phê duyệt thương mại.');
        }
        sendSuccess(
          res,
          200,
          {
            steps: CONTROLLED_LAUNCH_STEPS,
            history: getCommercialApprovalHistory(),
          },
          requestId
        );
        return;
      }
      if (req.method === 'POST') {
        if (actor.role !== 'super_admin') {
          throw new AppError(403, 'FORBIDDEN', 'Chỉ Super Admin mới được ghi nhận phê duyệt hoặc rollback thương mại.');
        }
        const body = parseJsonBody(req);
        rejectSpoofedRoleClaim(body);
        const decision =
          body.decision === 'APPROVED_PILOT' ||
          body.decision === 'REQUEST_COMMERCIAL' ||
          body.decision === 'EMERGENCY_ROLLBACK'
            ? body.decision
            : null;
        if (!decision) {
          throw new AppError(400, 'VALIDATION_ERROR', 'Giá trị decision không hợp lệ.');
        }
        const targetMode = typeof body.targetMode === 'string' ? body.targetMode.trim().toLowerCase() : 'precommercial';
        const note = typeof body.note === 'string' ? body.note : '';
        const outcome = recordCommercialApprovalDecision({
          actorEmail: actor.email || actor.uid,
          targetMode,
          decision,
          note,
        });
        sendSuccess(res, outcome.blocked ? 409 : 200, outcome, requestId);
        return;
      }
      throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
    }

    if (action === 'rbac_matrix') {
      if (req.method !== 'GET') throw new AppError(405, 'METHOD_NOT_ALLOWED', 'Method not allowed');
      const actor = await requireAuth(req);
      if (!isGlobalAdminActor(actor) && !hasPermission(actor.role, 'audit:read')) {
        throw new AppError(403, 'FORBIDDEN', 'Chỉ quản trị viên mới được xem ma trận phân quyền.');
      }
      sendSuccess(res, 200, { matrix: MODULE_PERMISSION_MATRIX, actorRole: actor.role }, requestId);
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
