/**
 * NEXO ONE ASIA V5.3.0 — Canonical Order Lifecycle 360 State Machine
 * Enforces valid state transitions across all 11 commercial order states.
 * Pure TypeScript module — zero external dependencies.
 */

export type OrderLifecycleState =
  | 'DRAFT'
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'PROCESSING'
  | 'FULFILLED'
  | 'ACTIVE'
  | 'EXPIRED'
  | 'CANCELLED'
  | 'REFUND_PENDING'
  | 'REFUNDED'
  | 'FAILED';

export const ALL_ORDER_LIFECYCLE_STATES: ReadonlyArray<OrderLifecycleState> = [
  'DRAFT',
  'PENDING_PAYMENT',
  'PAID',
  'PROCESSING',
  'FULFILLED',
  'ACTIVE',
  'EXPIRED',
  'CANCELLED',
  'REFUND_PENDING',
  'REFUNDED',
  'FAILED',
];

export const ALLOWED_ORDER_TRANSITIONS: Readonly<
  Record<OrderLifecycleState, ReadonlySet<OrderLifecycleState>>
> = {
  DRAFT: new Set(['PENDING_PAYMENT', 'CANCELLED', 'FAILED']),
  PENDING_PAYMENT: new Set(['PAID', 'CANCELLED', 'EXPIRED', 'FAILED']),
  PAID: new Set(['PROCESSING', 'FULFILLED', 'ACTIVE', 'REFUND_PENDING', 'CANCELLED']),
  PROCESSING: new Set(['FULFILLED', 'ACTIVE', 'FAILED', 'REFUND_PENDING']),
  FULFILLED: new Set(['ACTIVE', 'EXPIRED', 'REFUND_PENDING']),
  ACTIVE: new Set(['EXPIRED', 'REFUND_PENDING', 'CANCELLED']),
  EXPIRED: new Set(['PENDING_PAYMENT', 'CANCELLED']),
  CANCELLED: new Set([]),
  REFUND_PENDING: new Set(['REFUNDED', 'PAID', 'FAILED']),
  REFUNDED: new Set([]),
  FAILED: new Set(['PENDING_PAYMENT', 'CANCELLED']),
};

export function normalizeOrderLifecycleState(raw: unknown): OrderLifecycleState | null {
  if (typeof raw !== 'string') return null;
  const upper = raw.trim().toUpperCase().replace(/[\s-]+/g, '_');
  if ((ALL_ORDER_LIFECYCLE_STATES as ReadonlyArray<string>).includes(upper)) {
    return upper as OrderLifecycleState;
  }
  switch (upper) {
    case 'NEW':
    case 'CREATED':
      return 'DRAFT';
    case 'AWAITING_PAYMENT':
    case 'PENDING':
    case 'UNPAID':
      return 'PENDING_PAYMENT';
    case 'IN_PROGRESS':
    case 'PROVISIONING':
      return 'PROCESSING';
    case 'COMPLETED':
    case 'DONE':
      return 'FULFILLED';
    case 'RUNNING':
      return 'ACTIVE';
    case 'CANCELED':
      return 'CANCELLED';
    default:
      return null;
  }
}

export function isValidOrderTransition(
  from: OrderLifecycleState,
  to: OrderLifecycleState
): boolean {
  if (from === to) return true;
  return ALLOWED_ORDER_TRANSITIONS[from]?.has(to) ?? false;
}

export function assertValidOrderTransition(
  from: OrderLifecycleState,
  to: OrderLifecycleState
): void {
  if (!isValidOrderTransition(from, to)) {
    throw new Error(`Invalid order lifecycle transition: ${from} -> ${to}`);
  }
}
