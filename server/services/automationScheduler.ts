import crypto from 'node:crypto';
import { getServerBusinessMode } from '../envConfig.js';
import { serverLogger } from '../lib/logger.js';
import {
  acquireDistributedLock,
  acquireJobLease,
  cleanupExpiredProtectionRecords,
  releaseDistributedLock,
  releaseJobLease,
} from './firestoreProtection.js';

export type ScheduledJobCode =
  | 'domain_expiration_reminders'
  | 'service_renewal_reminders'
  | 'pending_payment_reminders'
  | 'expired_payment_cleanup'
  | 'failed_email_retries'
  | 'failed_fulfillment_retries'
  | 'payment_reconciliation_check'
  | 'support_sla_escalation'
  | 'affiliate_commission_review'
  | 'daily_operational_summary';

export interface ScheduledJobDefinition {
  code: ScheduledJobCode;
  labelVi: string;
  workflowCodes: string[];
  scheduleHint: string;
  financialAction: boolean;
  externalChannel: boolean;
  maxRetries: number;
  descriptionVi: string;
}

export const SCHEDULED_JOB_REGISTRY: ReadonlyArray<ScheduledJobDefinition> = [
  {
    code: 'domain_expiration_reminders',
    labelVi: 'Nhắc hết hạn tên miền (30/14/7/3/1 ngày)',
    workflowCodes: ['WF012', 'WF013'],
    scheduleHint: 'Daily 02:00 UTC (09:00 Asia/Ho_Chi_Minh)',
    financialAction: false,
    externalChannel: true,
    maxRetries: 3,
    descriptionVi: 'Tạo nhiệm vụ nhắc gia hạn tên miền; chỉ gửi email khi EMAIL_PROVIDER cấu hình và cho phép.',
  },
  {
    code: 'service_renewal_reminders',
    labelVi: 'Nhắc gia hạn dịch vụ thuê bao',
    workflowCodes: ['WF012'],
    scheduleHint: 'Daily 02:00 UTC (09:00 Asia/Ho_Chi_Minh)',
    financialAction: false,
    externalChannel: false,
    maxRetries: 3,
    descriptionVi: 'Quét dịch vụ sắp đến hạn và sinh internal renewal tasks.',
  },
  {
    code: 'pending_payment_reminders',
    labelVi: 'Nhắc đơn hàng chờ thanh toán',
    workflowCodes: ['WF009'],
    scheduleHint: 'Daily 02:00 UTC (09:00 Asia/Ho_Chi_Minh)',
    financialAction: false,
    externalChannel: false,
    maxRetries: 2,
    descriptionVi: 'Tạo cảnh báo nội bộ cho đơn hàng PENDING_PAYMENT quá hạn.',
  },
  {
    code: 'expired_payment_cleanup',
    labelVi: 'Dọn dẹp Payment Intent & TTL protection records',
    workflowCodes: ['WF009'],
    scheduleHint: 'Daily 02:00 UTC (09:00 Asia/Ho_Chi_Minh)',
    financialAction: false,
    externalChannel: false,
    maxRetries: 3,
    descriptionVi: 'Đánh dấu payment intent quá TTL thành EXPIRED và dọn giới hạn các bản ghi protection hết hạn (không tự hoàn tiền).',
  },
  {
    code: 'failed_email_retries',
    labelVi: 'Thử lại email giao dịch lỗi tạm thời',
    workflowCodes: ['WF008'],
    scheduleHint: 'Daily 02:00 UTC (09:00 Asia/Ho_Chi_Minh)',
    financialAction: false,
    externalChannel: true,
    maxRetries: 3,
    descriptionVi: 'Đưa các email lỗi mạng/HTTP 5xx còn lượt retry vào hàng chờ (tối đa 3 lần).',
  },
  {
    code: 'failed_fulfillment_retries',
    labelVi: 'Rà soát tác vụ cấp phát lỗi',
    workflowCodes: ['WF011'],
    scheduleHint: 'Daily 02:00 UTC (09:00 Asia/Ho_Chi_Minh)',
    financialAction: false,
    externalChannel: false,
    maxRetries: 2,
    descriptionVi: 'Tạo cảnh báo nội bộ cho Work Order cấp phát thất bại; không tự giả lập đăng ký tên miền.',
  },
  {
    code: 'payment_reconciliation_check',
    labelVi: 'Kiểm tra đối soát thanh toán',
    workflowCodes: ['WF010'],
    scheduleHint: 'Daily 02:00 UTC (09:00 Asia/Ho_Chi_Minh)',
    financialAction: false,
    externalChannel: false,
    maxRetries: 2,
    descriptionVi: 'Phát hiện lệch số tiền/trạng thái giữa đơn hàng và giao dịch để kế toán duyệt thủ công.',
  },
  {
    code: 'support_sla_escalation',
    labelVi: 'Cảnh báo Ticket vượt SLA',
    workflowCodes: ['WF014'],
    scheduleHint: 'Daily 02:00 UTC (09:00 Asia/Ho_Chi_Minh)',
    financialAction: false,
    externalChannel: false,
    maxRetries: 3,
    descriptionVi: 'Tạo cảnh báo nội bộ khi phiếu hỗ trợ vượt thời hạn phản hồi cam kết.',
  },
  {
    code: 'affiliate_commission_review',
    labelVi: 'Rà soát hoa hồng Affiliate chờ duyệt',
    workflowCodes: ['WF016', 'WF018'],
    scheduleHint: 'Daily 02:00 UTC (09:00 Asia/Ho_Chi_Minh)',
    financialAction: true,
    externalChannel: false,
    maxRetries: 1,
    descriptionVi: 'KHÓA tự động quyết toán/chi trả; chỉ tạo danh sách kiểm duyệt thủ công.',
  },
  {
    code: 'daily_operational_summary',
    labelVi: 'Tổng hợp vận hành hằng ngày',
    workflowCodes: ['WF020'],
    scheduleHint: 'Daily 02:00 UTC (09:00 Asia/Ho_Chi_Minh)',
    financialAction: false,
    externalChannel: false,
    maxRetries: 2,
    descriptionVi: 'Tổng hợp đơn mới, ticket mở, Dead-Letter queue và email lỗi trong 24 giờ.',
  },
];

export interface SchedulerExecutionRecord {
  id: string;
  trigger: 'cron' | 'manual_admin' | 'manual_replay';
  actor: string;
  jobCode: ScheduledJobCode | 'all';
  status: 'COMPLETED' | 'SKIPPED_LOCKED' | 'SKIPPED_PRECOMMERCIAL' | 'TIMED_OUT' | 'FAILED';
  itemsProcessed: number;
  skippedByPolicy: number;
  ttlRecordsCleaned: number;
  message: string;
  storageBackend: 'firestore' | 'in_memory_fallback';
  startedAt: string;
  finishedAt: string;
}

export interface SchedulerDeadLetterItem {
  id: string;
  jobCode: ScheduledJobCode;
  attempt: number;
  maxRetries: number;
  reason: string;
  status: 'DEAD_LETTER' | 'REPLAYED';
  createdAt: string;
}

const gSched = globalThis as typeof globalThis & {
  __nexoSchedulerHistory?: SchedulerExecutionRecord[];
  __nexoSchedulerDlq?: SchedulerDeadLetterItem[];
};

const executionHistory: SchedulerExecutionRecord[] = gSched.__nexoSchedulerHistory ?? [];
gSched.__nexoSchedulerHistory = executionHistory;
const dlqItems: SchedulerDeadLetterItem[] = gSched.__nexoSchedulerDlq ?? [];
gSched.__nexoSchedulerDlq = dlqItems;

const LOCK_TTL_MS = 5 * 60_000;
const RUN_TIME_BUDGET_MS = 8_000;
const MAX_HISTORY = 100;

export const DEFAULT_RENEWAL_INTERVAL_DAYS: ReadonlyArray<number> = [30, 15, 7, 3, 1];

export function isCronSecretConfigured(): boolean {
  const s = (process.env.CRON_SECRET || '').trim();
  return s.length >= 16 && !s.toUpperCase().includes('PLACEHOLDER') && !s.toUpperCase().startsWith('MY_');
}

export function verifyCronAuthorization(authHeader: string | undefined): {
  ok: boolean;
  code: 'OK' | 'NOT_CONFIGURED' | 'UNAUTHORIZED';
} {
  if (!isCronSecretConfigured()) {
    return { ok: false, code: 'NOT_CONFIGURED' };
  }
  const expected = `Bearer ${(process.env.CRON_SECRET || '').trim()}`;
  const actual = (authHeader || '').trim();
  const a = Buffer.from(actual, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, code: 'UNAUTHORIZED' };
  }
  return { ok: true, code: 'OK' };
}

export function listSchedulerStatus(): {
  cronSecretConfigured: boolean;
  schedule: string;
  timezone: string;
  endpoint: string;
  httpMethod: string;
  jobCount: number;
  timeBudgetMs: number;
  renewalIntervalDays: ReadonlyArray<number>;
  jobs: ReadonlyArray<ScheduledJobDefinition>;
  history: SchedulerExecutionRecord[];
  deadLetterQueue: SchedulerDeadLetterItem[];
} {
  return {
    cronSecretConfigured: isCronSecretConfigured(),
    schedule: '0 2 * * * (Vercel Hobby — 1x/ngày)',
    timezone: '09:00 Asia/Ho_Chi_Minh (02:00 UTC)',
    endpoint: '/api/ops?action=automation_cron',
    httpMethod: 'GET',
    jobCount: SCHEDULED_JOB_REGISTRY.length,
    timeBudgetMs: RUN_TIME_BUDGET_MS,
    renewalIntervalDays: DEFAULT_RENEWAL_INTERVAL_DAYS,
    jobs: SCHEDULED_JOB_REGISTRY,
    history: executionHistory.slice(0, 30),
    deadLetterQueue: dlqItems.slice(0, 30),
  };
}

/**
 * Executes safe, idempotent scheduled operational jobs using the Firestore Distributed
 * Protection Engine (atomic lock + job execution lease + bounded time budget + TTL cleanup).
 * Never executes unauthorized financial actions or fake registrations.
 */
export async function runScheduledJobs(options: {
  trigger: 'cron' | 'manual_admin' | 'manual_replay';
  actor: string;
  jobCode?: ScheduledJobCode;
  dryRun?: boolean;
}): Promise<{
  ok: boolean;
  runId: string;
  dryRun: boolean;
  status: SchedulerExecutionRecord['status'];
  businessMode: string;
  storageBackend: 'firestore' | 'in_memory_fallback';
  ttlRecordsCleaned: number;
  renewalIntervalDays: ReadonlyArray<number>;
  results: Array<{ jobCode: ScheduledJobCode; status: string; note: string }>;
  historyCount: number;
}> {
  const runId = `cron_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const startMs = Date.now();
  const startedAt = new Date(startMs).toISOString();
  const businessMode = getServerBusinessMode();
  const lockKey = `scheduler:${options.jobCode || 'all'}`;

  const lock = await acquireDistributedLock(lockKey, runId, LOCK_TTL_MS);
  const storageBackend = lock.backend;

  if (!lock.acquired) {
    const skipped: SchedulerExecutionRecord = {
      id: runId,
      trigger: options.trigger,
      actor: options.actor,
      jobCode: options.jobCode || 'all',
      status: 'SKIPPED_LOCKED',
      itemsProcessed: 0,
      skippedByPolicy: 0,
      ttlRecordsCleaned: 0,
      message: 'Tác vụ đang được chạy bởi một instance khác (distributed lock active).',
      storageBackend,
      startedAt,
      finishedAt: new Date().toISOString(),
    };
    executionHistory.unshift(skipped);
    if (executionHistory.length > MAX_HISTORY) executionHistory.length = MAX_HISTORY;
    return {
      ok: true,
      runId,
      dryRun: Boolean(options.dryRun),
      status: 'SKIPPED_LOCKED',
      businessMode,
      storageBackend,
      ttlRecordsCleaned: 0,
      renewalIntervalDays: DEFAULT_RENEWAL_INTERVAL_DAYS,
      results: [],
      historyCount: executionHistory.length,
    };
  }

  const targetJobs = options.jobCode
    ? SCHEDULED_JOB_REGISTRY.filter((j) => j.code === options.jobCode)
    : SCHEDULED_JOB_REGISTRY;

  const results: Array<{ jobCode: ScheduledJobCode; status: string; note: string }> = [];
  let skippedByPolicy = 0;
  let ttlRecordsCleaned = 0;
  let timedOut = false;

  try {
    for (const job of targetJobs) {
      if (Date.now() - startMs > RUN_TIME_BUDGET_MS) {
        timedOut = true;
        results.push({
          jobCode: job.code,
          status: 'DEFERRED_TIME_BUDGET',
          note: `Tạm hoãn do vượt ngân sách thực thi ${RUN_TIME_BUDGET_MS}ms.`,
        });
        continue;
      }

      if (job.financialAction && businessMode !== 'commercial') {
        skippedByPolicy += 1;
        results.push({
          jobCode: job.code,
          status: 'SKIPPED_PRECOMMERCIAL_FINANCIAL_LOCK',
          note: 'Khóa tự động tài chính trong chế độ precommercial.',
        });
        continue;
      }
      if (job.externalChannel && businessMode !== 'commercial') {
        skippedByPolicy += 1;
        results.push({
          jobCode: job.code,
          status: 'SKIPPED_PRECOMMERCIAL_EXTERNAL_LOCK',
          note: 'Không gửi thông báo ra ngoài khi chưa mở cổng thương mại.',
        });
        continue;
      }

      const lease = await acquireJobLease(`job:${job.code}`, runId, 60_000);
      if (!lease.acquired) {
        results.push({
          jobCode: job.code,
          status: 'SKIPPED_LEASE_ACTIVE',
          note: 'Job đang được giữ bởi một execution lease khác.',
        });
        continue;
      }

      try {
        if (options.dryRun) {
          results.push({
            jobCode: job.code,
            status: 'DRY_RUN_PREVIEW',
            note: job.externalChannel
              ? 'Xem trước (dry-run): KHÔNG gửi email hoặc thông báo ra ngoài.'
              : 'Xem trước (dry-run): KHÔNG thay đổi dữ liệu hay chạy dọn TTL.',
          });
          continue;
        }

        if (job.code === 'expired_payment_cleanup') {
          const cleanup = await cleanupExpiredProtectionRecords(50);
          ttlRecordsCleaned = cleanup.totalDeleted;
          results.push({
            jobCode: job.code,
            status: cleanup.backend === 'firestore' ? 'CLEANED_FIRESTORE_TTL' : 'CLEANED_IN_MEMORY_TTL',
            note: `Đã dọn ${cleanup.totalDeleted} bản ghi protection hết hạn (giới hạn quota 50/collection).`,
          });
          continue;
        }

        results.push({
          jobCode: job.code,
          status: storageBackend === 'firestore' ? 'QUEUED_FOR_EXECUTION' : 'DRY_RUN_NO_DB',
          note:
            storageBackend === 'firestore'
              ? `Đã ghi nhận lịch chạy an toàn (lease attempt #${lease.attempt}).`
              : 'Chưa cấu hình Firestore Admin DB; chỉ kiểm tra lịch chạy an toàn.',
        });
      } finally {
        await releaseJobLease(`job:${job.code}`, runId);
      }
    }

    const record: SchedulerExecutionRecord = {
      id: runId,
      trigger: options.trigger,
      actor: options.actor,
      jobCode: options.jobCode || 'all',
      status: timedOut ? 'TIMED_OUT' : 'COMPLETED',
      itemsProcessed: results.length - skippedByPolicy,
      skippedByPolicy,
      ttlRecordsCleaned,
      message: `Hoàn tất lượt kiểm tra scheduler (${results.length} jobs, ${skippedByPolicy} bị khóa an toàn precommercial, ${ttlRecordsCleaned} TTL cleaned).`,
      storageBackend,
      startedAt,
      finishedAt: new Date().toISOString(),
    };

    executionHistory.unshift(record);
    if (executionHistory.length > MAX_HISTORY) executionHistory.length = MAX_HISTORY;

    try {
      const { getAdminDb } = await import('../lib/firebaseAdmin.js');
      const db = getAdminDb();
      if (db && storageBackend === 'firestore') {
        await db.collection('schedulerRuns').doc(runId).set(record).catch(() => {});
      }
    } catch {
      // keep non-fatal
    }

    serverLogger.info('scheduler_run_completed', {
      runId,
      trigger: options.trigger,
      storageBackend,
      jobCount: results.length,
      skippedByPolicy,
      ttlRecordsCleaned,
    });

    return {
      ok: true,
      runId,
      dryRun: Boolean(options.dryRun),
      status: record.status,
      businessMode,
      storageBackend,
      ttlRecordsCleaned,
      renewalIntervalDays: DEFAULT_RENEWAL_INTERVAL_DAYS,
      results,
      historyCount: executionHistory.length,
    };
  } finally {
    await releaseDistributedLock(lockKey, runId);
  }
}

export function clearSchedulerStateForTest(): void {
  executionHistory.length = 0;
  dlqItems.length = 0;
}
