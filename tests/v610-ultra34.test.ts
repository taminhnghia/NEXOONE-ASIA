import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { getPublicRuntimeConfig, getServerPaymentFeatureFlags } from '../server/envConfig.js';
import { CLIENT_ENV } from '../src/config/env.js';
import { PAYMENT_PLATFORM_VERSION } from '../src/data/paymentCore.js';
import {
  isValidStandardOrderTransition,
  isValidStandardPaymentTransition,
  isValidStandardServiceTransition,
  mapLegacyOrderLifecycle,
} from '../server/lib/orderLifecycle.js';
import {
  clearSchedulerStateForTest,
  DEFAULT_RENEWAL_INTERVAL_DAYS,
  listSchedulerStatus,
  runScheduledJobs,
} from '../server/services/automationScheduler.js';

function countFiles(dir: string): number {
  return fs.readdirSync(dir, { withFileTypes: true }).reduce((acc, entry) => {
    const full = path.join(dir, entry.name);
    return acc + (entry.isDirectory() ? countFiles(full) : 1);
  }, 0);
}

describe('ULTRA PROMPT 34 — NEXO ONE ASIA V6.3.2 Commercial Acceptance', () => {
  it('syncs V6.3.2 version, separates ESLint from typecheck, keeps api=12/12 & safety locks active', () => {
    const pkg = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf8')) as {
      version: string;
      scripts: Record<string, string>;
      devDependencies: Record<string, string>;
    };
    expect(pkg.version).toBe('6.3.2');
    expect(pkg.scripts.lint).toContain('eslint');
    expect(pkg.scripts.typecheck).toBe('tsc --noEmit');
    expect(pkg.scripts['claims:dry-run']).toContain('migrate-owner-custom-claims.mjs');
    // Ensure rules-unit-testing version was never accidentally altered
    expect(pkg.devDependencies['@firebase/rules-unit-testing']).toBe('^6.0.0');

    expect(CLIENT_ENV.version).toBe('V6.3.2');
    expect(PAYMENT_PLATFORM_VERSION).toBe('V6.3.2');
    expect(getPublicRuntimeConfig().version).toBe('V6.3.2');
    expect(getPublicRuntimeConfig().businessMode).toBe('precommercial');
    expect(countFiles(path.resolve('api'))).toBe(12);

    const flags = getServerPaymentFeatureFlags();
    for (const v of Object.values(flags)) expect(v).toBe(false);

    expect(fs.existsSync(path.resolve('eslint.config.mjs'))).toBe(true);
    expect(fs.readFileSync(path.resolve('public/robots.txt'), 'utf8')).toContain('V6.3.2');
  });

  it('enforces separated Order, Payment, and Service state machines with legacy compatibility', () => {
    // Order transitions
    expect(isValidStandardOrderTransition('DRAFT', 'PENDING_CONFIRMATION')).toBe(true);
    expect(isValidStandardOrderTransition('PENDING_CONFIRMATION', 'CONFIRMED')).toBe(true);
    expect(isValidStandardOrderTransition('CONFIRMED', 'PROCESSING')).toBe(true);
    expect(isValidStandardOrderTransition('PROCESSING', 'COMPLETED')).toBe(true);
    expect(isValidStandardOrderTransition('COMPLETED', 'DRAFT')).toBe(false);
    expect(isValidStandardOrderTransition('CANCELLED', 'CONFIRMED')).toBe(false);

    // Payment transitions
    expect(isValidStandardPaymentTransition('UNPAID', 'PENDING')).toBe(true);
    expect(isValidStandardPaymentTransition('PENDING', 'PAID')).toBe(true);
    expect(isValidStandardPaymentTransition('PAID', 'REFUND_PENDING')).toBe(true);
    expect(isValidStandardPaymentTransition('REFUND_PENDING', 'REFUNDED')).toBe(true);
    expect(isValidStandardPaymentTransition('REFUNDED', 'PAID')).toBe(false);

    // Service transitions
    expect(isValidStandardServiceTransition('PENDING_ACTIVATION', 'ACTIVATING')).toBe(true);
    expect(isValidStandardServiceTransition('ACTIVATING', 'ACTIVE')).toBe(true);
    expect(isValidStandardServiceTransition('ACTIVE', 'EXPIRING')).toBe(true);
    expect(isValidStandardServiceTransition('EXPIRING', 'EXPIRED')).toBe(true);
    expect(isValidStandardServiceTransition('TERMINATED', 'ACTIVE')).toBe(false);

    // Legacy mapping
    expect(mapLegacyOrderLifecycle('PAID')).toEqual({
      orderState: 'CONFIRMED',
      paymentState: 'PAID',
      serviceState: 'PENDING_ACTIVATION',
    });
    expect(mapLegacyOrderLifecycle('ACTIVE')).toEqual({
      orderState: 'COMPLETED',
      paymentState: 'PAID',
      serviceState: 'ACTIVE',
    });
    expect(mapLegacyOrderLifecycle('REFUNDED')).toEqual({
      orderState: 'CANCELLED',
      paymentState: 'REFUNDED',
      serviceState: 'TERMINATED',
    });
  });

  it('supports configurable 30/15/7/3/1-day renewal intervals and safe dry-run scheduler execution', async () => {
    clearSchedulerStateForTest();
    expect(DEFAULT_RENEWAL_INTERVAL_DAYS).toEqual([30, 15, 7, 3, 1]);
    expect(listSchedulerStatus().renewalIntervalDays).toEqual([30, 15, 7, 3, 1]);

    const res = await runScheduledJobs({
      trigger: 'manual_admin',
      actor: 'test@nexoone.asia',
      dryRun: true,
    });
    expect(res.ok).toBe(true);
    expect(res.dryRun).toBe(true);
    expect(res.ttlRecordsCleaned).toBe(0);
    expect(res.renewalIntervalDays).toEqual([30, 15, 7, 3, 1]);
    // Every non-locked job in dryRun mode returns DRY_RUN_PREVIEW
    const previews = res.results.filter((r) => r.status === 'DRY_RUN_PREVIEW');
    expect(previews.length).toBeGreaterThan(0);
  });

  it('executes custom-claims migration script safely in dry-run preview mode without mutating production', () => {
    const out = execFileSync(
      'node',
      ['scripts/migrate-owner-custom-claims.mjs', '--email=taminhnghia.com@gmail.com', '--dry-run'],
      {
        encoding: 'utf8',
        env: { ...process.env, FIREBASE_SERVICE_ACCOUNT_JSON: '' },
      }
    );
    expect(out).toContain('DRY_RUN');
    expect(out).toContain('DRY_RUN_PREVIEW_ONLY');
    expect(out).toContain('super_admin');
  });

  it('wires Operations Center, 15-section System Setup Wizard, Reconciliation, 16 readiness categories & hardened PWA fallback', () => {
    const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');
    expect(appSrc).toContain('operations-center');
    expect(appSrc).toContain('AdminOperationsCenterPage');
    expect(appSrc).toContain('system-setup');
    expect(appSrc).toContain('AdminSystemSetupPage');
    expect(appSrc).toContain('finance/reconciliation');
    expect(appSrc).toContain('AdminPaymentReconciliationPage');

    const setupSrc = fs.readFileSync(path.resolve('src/pages/admin/AdminSystemSetupPage.tsx'), 'utf8');
    expect(setupSrc).toContain('THIẾT LẬP HỆ THỐNG');
    expect(setupSrc).toContain("number: '01'");
    expect(setupSrc).toContain("number: '15'");

    const opsSrc = fs.readFileSync(path.resolve('src/pages/admin/AdminOperationsCenterPage.tsx'), 'utf8');
    expect(opsSrc).toContain('TRUNG TÂM ĐIỀU HÀNH');

    const readySrc = fs.readFileSync(path.resolve('src/pages/admin/AdminProductionReadinessPage.tsx'), 'utf8');
    expect(readySrc).toContain('16 Hạng mục Sẵn sàng Độc lập');
    for (const cat of [
      'Application',
      'Infrastructure',
      'Authentication',
      'Authorization',
      'Database',
      'Payment',
      'Email',
      'Domain',
      'Product master data',
      'Partner operations',
      'Finance',
      'Customer support',
      'Legal information',
      'Backup',
      'Monitoring',
      'Owner approval',
    ]) {
      expect(readySrc).toContain(cat);
    }

    const viteCfg = fs.readFileSync(path.resolve('vite.config.ts'), 'utf8');
    expect(viteCfg).toContain('admin|super-admin|account|partner|workspace|payment|checkout|auth');
  });
});
