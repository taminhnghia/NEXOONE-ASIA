import crypto from 'node:crypto';

/**
 * NEXO ONE ASIA V6.2.0 — Isolated PayOS Sandbox Fixtures & Verification Helper
 *
 * SECURITY CONTRACT:
 * - Strictly for automated tests and isolated sandbox verification.
 * - Production MUST NEVER load these fixtures as live transactions.
 * - Never triggers outbound network requests or real money movement.
 */

export const PAYOS_FIXTURE_TAG = 'ISOLATED_TEST_FIXTURE' as const;

export interface PayOsSandboxScenario {
  id: string;
  fixtureTag: typeof PAYOS_FIXTURE_TAG;
  name: string;
  orderCode: number;
  expectedAmountVnd: number;
  receivedAmountVnd: number;
  eventSequence: number;
  duplicateOfEventId?: string;
  expired?: boolean;
  cancelled?: boolean;
  refundRequested?: boolean;
  expectedOutcome:
    | 'MATCHED_PAID'
    | 'IGNORED_DUPLICATE'
    | 'FLAGGED_AMOUNT_MISMATCH'
    | 'RECONCILED_DELAYED'
    | 'MARKED_EXPIRED'
    | 'MARKED_CANCELLED'
    | 'PENDING_REFUND_APPROVAL';
}

export const PAYOS_SANDBOX_SCENARIOS: ReadonlyArray<PayOsSandboxScenario> = [
  {
    id: 'payos_fx_valid',
    fixtureTag: PAYOS_FIXTURE_TAG,
    name: 'Valid exact-amount payment webhook',
    orderCode: 990001001,
    expectedAmountVnd: 199000,
    receivedAmountVnd: 199000,
    eventSequence: 1,
    expectedOutcome: 'MATCHED_PAID',
  },
  {
    id: 'payos_fx_duplicate',
    fixtureTag: PAYOS_FIXTURE_TAG,
    name: 'Duplicate webhook delivery (idempotent ignore)',
    orderCode: 990001001,
    expectedAmountVnd: 199000,
    receivedAmountVnd: 199000,
    eventSequence: 2,
    duplicateOfEventId: 'evt_payos_990001001_1',
    expectedOutcome: 'IGNORED_DUPLICATE',
  },
  {
    id: 'payos_fx_mismatch',
    fixtureTag: PAYOS_FIXTURE_TAG,
    name: 'Incorrect received amount (underpaid mismatch)',
    orderCode: 990001002,
    expectedAmountVnd: 500000,
    receivedAmountVnd: 450000,
    eventSequence: 1,
    expectedOutcome: 'FLAGGED_AMOUNT_MISMATCH',
  },
  {
    id: 'payos_fx_delayed',
    fixtureTag: PAYOS_FIXTURE_TAG,
    name: 'Delayed valid webhook after initial pending state',
    orderCode: 990001003,
    expectedAmountVnd: 1200000,
    receivedAmountVnd: 1200000,
    eventSequence: 1,
    expectedOutcome: 'RECONCILED_DELAYED',
  },
  {
    id: 'payos_fx_expired',
    fixtureTag: PAYOS_FIXTURE_TAG,
    name: 'Expired payment intent with zero received funds',
    orderCode: 990001004,
    expectedAmountVnd: 350000,
    receivedAmountVnd: 0,
    eventSequence: 1,
    expired: true,
    expectedOutcome: 'MARKED_EXPIRED',
  },
  {
    id: 'payos_fx_cancelled',
    fixtureTag: PAYOS_FIXTURE_TAG,
    name: 'User-cancelled payment link',
    orderCode: 990001005,
    expectedAmountVnd: 250000,
    receivedAmountVnd: 0,
    eventSequence: 1,
    cancelled: true,
    expectedOutcome: 'MARKED_CANCELLED',
  },
  {
    id: 'payos_fx_refund',
    fixtureTag: PAYOS_FIXTURE_TAG,
    name: 'Refund request after verified payment (requires Finance approval)',
    orderCode: 990001006,
    expectedAmountVnd: 750000,
    receivedAmountVnd: 750000,
    eventSequence: 2,
    refundRequested: true,
    expectedOutcome: 'PENDING_REFUND_APPROVAL',
  },
];

export function evaluatePayOsSandboxScenario(
  scenario: PayOsSandboxScenario,
  seenEventIds: Set<string>,
  delayed = false
): PayOsSandboxScenario['expectedOutcome'] {
  if (scenario.duplicateOfEventId && seenEventIds.has(scenario.duplicateOfEventId)) {
    return 'IGNORED_DUPLICATE';
  }
  if (scenario.cancelled) return 'MARKED_CANCELLED';
  if (scenario.expired && scenario.receivedAmountVnd === 0) return 'MARKED_EXPIRED';
  if (scenario.receivedAmountVnd !== scenario.expectedAmountVnd) {
    return 'FLAGGED_AMOUNT_MISMATCH';
  }
  if (scenario.refundRequested) return 'PENDING_REFUND_APPROVAL';
  return delayed ? 'RECONCILED_DELAYED' : 'MATCHED_PAID';
}

export function signPayOsSandboxPayload(payload: Record<string, string | number>, checksumKey: string): string {
  const canonical = Object.keys(payload)
    .sort()
    .map((k) => `${k}=${payload[k]}`)
    .join('&');
  return crypto.createHmac('sha256', checksumKey).update(canonical, 'utf8').digest('hex');
}

export function verifyPayOsSandboxSignature(
  payload: Record<string, string | number>,
  signature: string,
  checksumKey: string
): boolean {
  if (!signature || !checksumKey) return false;
  const expected = signPayOsSandboxPayload(payload, checksumKey);
  const a = Buffer.from(signature, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
