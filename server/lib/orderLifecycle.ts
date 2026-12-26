/**
 * NEXO ONE ASIA V6.2.0 — Canonical Order Lifecycle 360 State Machine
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

/* ============================================================================
 * V6.2.0 — Standardized Separated Order / Payment / Service State Machines
 * Backward-compatible with existing 11-state OrderLifecycleState records.
 * ============================================================================ */

export type StandardOrderState =
  | 'DRAFT'
  | 'PENDING_CONFIRMATION'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'CANCELLED';

export type StandardPaymentState =
  | 'UNPAID'
  | 'PENDING'
  | 'PAID'
  | 'FAILED'
  | 'EXPIRED'
  | 'REFUND_PENDING'
  | 'REFUNDED';

export type StandardServiceState =
  | 'PENDING_ACTIVATION'
  | 'ACTIVATING'
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'EXPIRING'
  | 'EXPIRED'
  | 'TERMINATED';

export const ALLOWED_STANDARD_ORDER_TRANSITIONS: Readonly<
  Record<StandardOrderState, ReadonlySet<StandardOrderState>>
> = {
  DRAFT: new Set(['PENDING_CONFIRMATION', 'CANCELLED']),
  PENDING_CONFIRMATION: new Set(['CONFIRMED', 'CANCELLED']),
  CONFIRMED: new Set(['PROCESSING', 'COMPLETED', 'CANCELLED']),
  PROCESSING: new Set(['COMPLETED', 'CANCELLED']),
  COMPLETED: new Set([]),
  CANCELLED: new Set([]),
};

export const ALLOWED_STANDARD_PAYMENT_TRANSITIONS: Readonly<
  Record<StandardPaymentState, ReadonlySet<StandardPaymentState>>
> = {
  UNPAID: new Set(['PENDING', 'PAID', 'FAILED', 'EXPIRED']),
  PENDING: new Set(['PAID', 'FAILED', 'EXPIRED']),
  PAID: new Set(['REFUND_PENDING', 'REFUNDED']),
  FAILED: new Set(['PENDING', 'UNPAID']),
  EXPIRED: new Set(['PENDING', 'UNPAID']),
  REFUND_PENDING: new Set(['REFUNDED', 'PAID', 'FAILED']),
  REFUNDED: new Set([]),
};

export const ALLOWED_STANDARD_SERVICE_TRANSITIONS: Readonly<
  Record<StandardServiceState, ReadonlySet<StandardServiceState>>
> = {
  PENDING_ACTIVATION: new Set(['ACTIVATING', 'ACTIVE', 'TERMINATED']),
  ACTIVATING: new Set(['ACTIVE', 'SUSPENDED', 'TERMINATED']),
  ACTIVE: new Set(['SUSPENDED', 'EXPIRING', 'EXPIRED', 'TERMINATED']),
  SUSPENDED: new Set(['ACTIVE', 'EXPIRED', 'TERMINATED']),
  EXPIRING: new Set(['ACTIVE', 'EXPIRED', 'SUSPENDED', 'TERMINATED']),
  EXPIRED: new Set(['ACTIVE', 'TERMINATED']),
  TERMINATED: new Set([]),
};

export function isValidStandardOrderTransition(from: StandardOrderState, to: StandardOrderState): boolean {
  return from === to || (ALLOWED_STANDARD_ORDER_TRANSITIONS[from]?.has(to) ?? false);
}

export function isValidStandardPaymentTransition(from: StandardPaymentState, to: StandardPaymentState): boolean {
  return from === to || (ALLOWED_STANDARD_PAYMENT_TRANSITIONS[from]?.has(to) ?? false);
}

export function isValidStandardServiceTransition(from: StandardServiceState, to: StandardServiceState): boolean {
  return from === to || (ALLOWED_STANDARD_SERVICE_TRANSITIONS[from]?.has(to) ?? false);
}

export function mapLegacyOrderLifecycle(state: OrderLifecycleState): {
  orderState: StandardOrderState;
  paymentState: StandardPaymentState;
  serviceState: StandardServiceState;
} {
  switch (state) {
    case 'DRAFT':
      return { orderState: 'DRAFT', paymentState: 'UNPAID', serviceState: 'PENDING_ACTIVATION' };
    case 'PENDING_PAYMENT':
      return { orderState: 'PENDING_CONFIRMATION', paymentState: 'PENDING', serviceState: 'PENDING_ACTIVATION' };
    case 'PAID':
      return { orderState: 'CONFIRMED', paymentState: 'PAID', serviceState: 'PENDING_ACTIVATION' };
    case 'PROCESSING':
      return { orderState: 'PROCESSING', paymentState: 'PAID', serviceState: 'ACTIVATING' };
    case 'FULFILLED':
    case 'ACTIVE':
      return { orderState: 'COMPLETED', paymentState: 'PAID', serviceState: 'ACTIVE' };
    case 'EXPIRED':
      return { orderState: 'CANCELLED', paymentState: 'EXPIRED', serviceState: 'EXPIRED' };
    case 'CANCELLED':
      return { orderState: 'CANCELLED', paymentState: 'UNPAID', serviceState: 'TERMINATED' };
    case 'REFUND_PENDING':
      return { orderState: 'COMPLETED', paymentState: 'REFUND_PENDING', serviceState: 'SUSPENDED' };
    case 'REFUNDED':
      return { orderState: 'CANCELLED', paymentState: 'REFUNDED', serviceState: 'TERMINATED' };
    case 'FAILED':
      return { orderState: 'PENDING_CONFIRMATION', paymentState: 'FAILED', serviceState: 'PENDING_ACTIVATION' };
  }
}

