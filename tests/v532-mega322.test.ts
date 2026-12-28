import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import {
  canAssignRole,
  hasModuleAction,
  MODULE_PERMISSION_MATRIX,
  normalizeRole,
} from '../server/lib/permissions.js';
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

describe('MEGA PROMPT 32.2 — NEXO ONE ASIA V6.3.2 (PWA, Unified Account & RBAC)', () => {
  it('configures valid PWA manifest icons, iOS meta tags, and VitePWA devOptions', () => {
    const viteCfg = fs.readFileSync(path.resolve('vite.config.ts'), 'utf8');
    expect(viteCfg).toContain('VitePWA');
    expect(viteCfg).toContain("short_name: 'NEXO ONE'");
    expect(viteCfg).toContain("display: 'standalone'");
    expect(viteCfg).toContain('navigateFallbackDenylist');
    expect(viteCfg).toContain("handler: 'NetworkOnly'");
    expect(viteCfg).toContain('enabled: false');

    const indexHtml = fs.readFileSync(path.resolve('index.html'), 'utf8');
    expect(indexHtml).toContain('apple-touch-icon.png');
    expect(indexHtml).toContain('apple-mobile-web-app-capable');
    expect(indexHtml).toContain('noindex, nofollow');

    for (const icon of ['pwa-192x192.png', 'pwa-512x512.png', 'pwa-maskable-512x512.png', 'apple-touch-icon.png']) {
      expect(fs.existsSync(path.resolve('public', icon))).toBe(true);
    }
  });

  it('enforces granular 10-role permission matrix and prevents privilege escalation', () => {
    const expectedRoles = [
      'super_admin',
      'admin',
      'operations',
      'sales',
      'finance',
      'support',
      'marketing',
      'partner',
      'affiliate',
      'customer',
    ] as const;
    expect(Object.keys(MODULE_PERMISSION_MATRIX).sort()).toEqual([...expectedRoles].sort());

    expect(normalizeRole('operations')).toBe('business_manager');
    expect(normalizeRole('marketing')).toBe('content_editor');

    // Financial approvals restricted to super_admin & finance
    expect(hasModuleAction('super_admin', 'finance', 'approve')).toBe(true);
    expect(hasModuleAction('finance', 'finance', 'approve')).toBe(true);
    expect(hasModuleAction('admin', 'finance', 'approve')).toBe(false);
    expect(hasModuleAction('sales', 'finance', 'approve')).toBe(false);
    expect(hasModuleAction('customer', 'finance', 'view')).toBe(false);

    // Super admin assignment strictly blocked for non-super-admins
    expect(canAssignRole('super_admin', 'super_admin')).toBe(true);
    expect(canAssignRole('system_admin', 'super_admin')).toBe(false);
    expect(canAssignRole('finance', 'super_admin')).toBe(false);
    expect(canAssignRole('system_admin', 'sales_staff')).toBe(true);
  });

  it('rejects unauthenticated GET /api/ops?action=rbac_matrix with HTTP 401 and keeps api=12/12', async () => {
    const req = {
      method: 'GET',
      url: '/api/ops?action=rbac_matrix',
      headers: {},
      query: { action: 'rbac_matrix' },
    } as unknown as Request;
    const res = createMockRes();
    await opsHandler(req, res);
    expect(res.statusCode).toBe(401);

    const countFiles = (dir: string): number =>
      fs.readdirSync(dir, { withFileTypes: true }).reduce((acc, entry) => {
        const full = path.join(dir, entry.name);
        return acc + (entry.isDirectory() ? countFiles(full) : 1);
      }, 0);
    expect(countFiles(path.resolve('api'))).toBe(12);
  });

  it('wires Global Account Center, WorkspaceSwitcher, Command Search, Settings Center, and grouped Admin Nav', () => {
    const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');
    expect(appSrc).toContain('GlobalAccountCenterPage');
    expect(appSrc).toContain('AdminSystemSettingsPage');
    expect(appSrc).toContain('OfflineIndicator');
    expect(appSrc).toContain("group: 'Tổng quan'");
    expect(appSrc).toContain("group: 'Thương mại'");
    expect(appSrc).toContain("group: 'Vận hành'");
    expect(appSrc).toContain("group: 'Đối tác'");
    expect(appSrc).toContain("group: 'Tài chính'");
    expect(appSrc).toContain("group: 'Hệ thống'");
    expect(appSrc).toContain("group: 'Tài khoản'");

    const portalSrc = fs.readFileSync(path.resolve('src/layouts/PortalLayout.tsx'), 'utf8');
    expect(portalSrc).toContain('WorkspaceSwitcher');
    expect(portalSrc).toContain('PortalCommandSearch');
    expect(portalSrc).toContain('PWAInstallButton');
    expect(portalSrc).toContain('AccountMenu');
    expect(portalSrc).toContain('sidebar-logout-btn');
  });
});
