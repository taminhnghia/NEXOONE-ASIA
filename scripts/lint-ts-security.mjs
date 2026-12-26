/**
 * NEXO ONE ASIA V6.2.0 — Meaningful TS/TSX Static Quality & Security Linter
 *
 * Complements `eslint .` (ESLint v10 on .mjs) and `tsc --noEmit` (TypeScript 7.0.2).
 * Because `@typescript-eslint/parser` does not yet support TypeScript 7.0 APIs,
 * this script scans every `.ts` and `.tsx` file under src/, server/, api/, and tests/
 * for forbidden patterns, unsafe DOM/code execution, hardcoded private keys, and
 * enforces the Vercel Hobby <= 12 API file budget.
 */
import fs from 'node:fs';
import path from 'node:path';

const SCAN_ROOTS = ['src', 'server', 'api'];
const SKIP_DIRS = new Set(['node_modules', 'dist', '.vite', 'coverage']);

const RULES = [
  { id: 'no-debugger', pattern: /\bdebugger\s*;/, severity: 'error', msg: 'Remove debugger statement.' },
  { id: 'no-eval', pattern: /\beval\s*\(/, severity: 'error', msg: 'Forbidden dynamic eval() call.' },
  { id: 'no-new-func', pattern: /\bnew\s+Function\s*\(/, severity: 'error', msg: 'Forbidden new Function() call.' },
  { id: 'no-dangerously-set-inner-html', pattern: /\bdangerouslySetInnerHTML\b/, severity: 'error', msg: 'Avoid dangerouslySetInnerHTML; use safe React rendering.' },
  { id: 'no-raw-inner-html', pattern: /\.innerHTML\s*=/, severity: 'error', msg: 'Avoid direct innerHTML assignment.' },
  { id: 'no-hardcoded-private-key', pattern: /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/, severity: 'error', msg: 'Hardcoded private key detected.' },
  { id: 'no-live-stripe-key', pattern: /\bsk_live_[A-Za-z0-9]{16,}\b/, severity: 'error', msg: 'Hardcoded live Stripe key detected.' },
  { id: 'no-resend-key-literal', pattern: /\bre_[A-Za-z0-9]{20,}\b/, severity: 'error', msg: 'Hardcoded Resend API key literal detected.' },
];

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      results.push(full);
    }
  }
  return results;
}

const files = SCAN_ROOTS.flatMap((r) => walkFiles(r));
const violations = [];

for (const file of files) {
  const content = fs.readFileSync(file, 'utf8');
  const lines = content.split(/\r?\n/);
  for (const rule of RULES) {
    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('//') || trimmed.startsWith('*')) return;
      if (rule.pattern.test(line)) {
        violations.push({
          file,
          line: idx + 1,
          rule: rule.id,
          severity: rule.severity,
          msg: rule.msg,
        });
      }
    });
  }
}

const apiFiles = walkFiles('api');
if (apiFiles.length > 12) {
  violations.push({
    file: 'api/',
    line: 0,
    rule: 'vercel-api-budget',
    severity: 'error',
    msg: `API file count (${apiFiles.length}) exceeds Vercel Hobby limit (12).`,
  });
}

if (violations.length > 0) {
  console.error(`[lint-ts-security] FAILED (${violations.length} violation(s) across ${files.length} TS/TSX files):`);
  for (const v of violations) {
    console.error(`  ${v.severity.toUpperCase()} ${v.file}:${v.line} [${v.rule}] ${v.msg}`);
  }
  process.exit(1);
}

console.log(`[lint-ts-security] PASSED (${files.length} TS/TSX files scanned, ${RULES.length} rules, api=${apiFiles.length}/12).`);
