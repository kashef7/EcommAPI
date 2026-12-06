import type { OrderStatusValue } from '@/core/format/order-status';
import { isValidGuid } from '@/core/validation/validators';

export const ORDER_POLL_INTERVAL_MS = 2_000;
export const ORDER_POLL_TIMEOUT_MS = 30_000;

export interface ParsedOrderDetailSearch {
  readonly orderId: string | null;
  readonly isValidId: boolean;
  readonly confirming: boolean;
}

export function parseOrderDetailSearch(search: string): ParsedOrderDetailSearch {
  const params = new URLSearchParams(search);
  const rawId = params.get('id')?.trim() ?? null;
  const isValidId = isValidGuid(rawId);
  const confirming = params.get('confirming') === '1';

  return {
    orderId: rawId,
    isValidId,
    confirming,
  };
}

export function parsePositivePageParam(search: string): number {
  const raw = new URLSearchParams(search).get('page')?.trim();
  if (!raw || !/^\d+$/.test(raw)) {
    return 1;
  }
  const parsed = Number.parseInt(raw, 10);
  return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : 1;
}

export function shouldPollOrderStatus(
  status: OrderStatusValue | undefined,
  confirming: boolean,
  timedOut: boolean,
): boolean {
  return confirming && !timedOut && status === 'PendingPayment';
}

export function hasPollingExpired(
  startedAtMs: number,
  nowMs: number,
  maxDurationMs: number = ORDER_POLL_TIMEOUT_MS,
): boolean {
  return nowMs - startedAtMs >= maxDurationMs;
}
