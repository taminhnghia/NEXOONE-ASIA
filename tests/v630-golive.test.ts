import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CLIENT_ENV } from '../src/config/env.js';
import { getPublicRuntimeConfig, getServerBusinessMode } from '../server/envConfig.js';
import { PAYMENT_PLATFORM_VERSION } from '../src/data/paymentCore.js';

const ROOT = process.cwd();

function countApiFiles(dir: string): number {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      total += countApiFiles(full);
    } else if (/\.(ts|js|mjs|cjs)$/.test(entry.name)) {
      total += 1;
    }
  }
  return total;
}

describe('NEXO ONE ASIA V6.3.1 — Production Go-Live Hardening', () => {
  it('synchronizes V6.3.1 across package, client, server, payment core, and robots.txt', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as { version: string };
    expect(pkg.version).toBe('6.3.1');
    expect(CLIENT_ENV.version).toBe('V6.3.1');
    expect(PAYMENT_PLATFORM_VERSION).toBe('V6.3.1');
    expect(getPublicRuntimeConfig().version).toBe('V6.3.1');
    expect(fs.readFileSync(path.join(ROOT, 'public/robots.txt'), 'utf8')).toContain('V6.3.1');
    expect(getServerBusinessMode()).toBe('precommercial');
    expect(countApiFiles(path.join(ROOT, 'api'))).toBe(12);
  });

  it('allows email/password provider profiles in firestore.rules and removes silent AuthContext bypass', () => {
    const rules = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');
    expect(rules).toContain("data.provider in ['google', 'facebook', 'password']");
    expect(rules).toContain('allow read, write: if false;');

    const authCtx = fs.readFileSync(path.join(ROOT, 'src/contexts/AuthContext.tsx'), 'utf8');
    expect(authCtx).not.toContain("if (detectedProvider === 'google' || detectedProvider === 'facebook')");
    expect(authCtx).not.toContain("if (member.provider === 'password') {\n          await updateProfile");
    expect(authCtx).toContain('Chưa thể đồng bộ hồ sơ thành viên với Firestore');
  });

  it('gates demo role switching strictly behind CLIENT_ENV.showDemoRoleSwitcher in PortalLayout', () => {
    const layout = fs.readFileSync(path.join(ROOT, 'src/layouts/PortalLayout.tsx'), 'utf8');
    expect(layout).toContain('CLIENT_ENV.showDemoRoleSwitcher ?');
    expect(layout).toContain('Đăng nhập tài khoản phù hợp');
    expect(layout).toContain('data-testid="sidebar-logout-btn"');
  });

  it('derives checkout idempotencyKey from full cart signature rather than item count only', () => {
    const checkout = fs.readFileSync(path.join(ROOT, 'src/pages/public/CartCheckoutPages.tsx'), 'utf8');
    expect(checkout).toContain('cartSignature');
    expect(checkout).not.toContain('[billableItems.length]');
    expect(checkout).toContain('selectedAddons');
  });

  it('keeps non-demo public copy free of unconditional Demo Mode claims and removes stale V4.0.1 readiness text', () => {
    const app = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
    expect(app).not.toContain('message: `Mã ${cleanRef} sẽ được gắn vào đơn hàng Demo tiếp theo.`');
    expect(app).not.toContain('subtitle="NEXO ONE (NXO) là nền tảng All-in-One');

    const readiness = fs.readFileSync(path.join(ROOT, 'server/services/readinessService.ts'), 'utf8');
    expect(readiness).not.toContain('Push commit V4.0.1');
    expect(readiness).not.toContain('Push V4.0.1');
    expect(readiness).toContain('V6.3.1');
  });
});
