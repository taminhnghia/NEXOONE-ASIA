/**
 * NEXO ONE ASIA V6.1.0 — ESLint v10 Flat Configuration
 *
 * NOTE: This repository uses TypeScript 7.0.2 (`tsc --noEmit` via `npm run typecheck`).
 * `@typescript-eslint/parser` currently throws on TypeScript 7.0 (`typescript-eslint`
 * supports TS <= 6.x until TS >= 7.1 API stabilization). Therefore, ESLint runs directly
 * on JavaScript/ESM modules (`scripts/*.mjs`, `*.mjs`), while full TypeScript static
 * checks run separately via `npm run typecheck`.
 */
export default [
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'coverage/**',
      '.vite/**',
      'public/sw.js',
      'public/workbox-*.js',
      '**/*.ts',
      '**/*.tsx',
    ],
  },
  {
    files: ['scripts/**/*.mjs', '*.mjs'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
    },
    rules: {
      'no-debugger': 'error',
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-unreachable': 'error',
      'no-duplicate-case': 'error',
      'eqeqeq': ['warn', 'always', { null: 'ignore' }],
      'no-var': 'error',
    },
  },
];
