import { describe, expect, it } from 'vitest';
import {
  hasPollingExpired,
  ORDER_POLL_TIMEOUT_MS,
  parseOrderDetailSearch,
  parsePositivePageParam,
  shouldPollOrderStatus,
} from './order-polling';

describe('order-polling', () => {
  it('parses valid guid and confirming flag from order detail search', () => {
    const parsed = parseOrderDetailSearch('?id=11111111-1111-4111-8111-111111111111&confirming=1');
    expect(parsed).toEqual({
      orderId: '11111111-1111-4111-8111-111111111111',
      isValidId: true,
      confirming: true,
    });
  });

  it('flags invalid or missing ids', () => {
    expect(parseOrderDetailSearch('?id=not-a-guid&confirming=1')).toEqual({
      orderId: 'not-a-guid',
      isValidId: false,
      confirming: true,
    });
    expect(parseOrderDetailSearch('')).toEqual({
      orderId: null,
      isValidId: false,
      confirming: false,
    });
  });

  it('parses positive page params safely', () => {
    expect(parsePositivePageParam('')).toBe(1);
    expect(parsePositivePageParam('?page=0')).toBe(1);
    expect(parsePositivePageParam('?page=-3')).toBe(1);
    expect(parsePositivePageParam('?page=abc')).toBe(1);
    expect(parsePositivePageParam('?page=3')).toBe(3);
  });

  it('polls only while confirming, not timed out, and status is PendingPayment', () => {
    expect(shouldPollOrderStatus('PendingPayment', true, false)).toBe(true);
    expect(shouldPollOrderStatus('Confirmed', true, false)).toBe(false);
    expect(shouldPollOrderStatus('Cancelled', true, false)).toBe(false);
    expect(shouldPollOrderStatus('PendingPayment', false, false)).toBe(false);
    expect(shouldPollOrderStatus('PendingPayment', true, true)).toBe(false);
    expect(shouldPollOrderStatus(undefined, true, false)).toBe(false);
  });

  it('expires once elapsed time reaches max duration', () => {
    expect(hasPollingExpired(1000, 1000 + ORDER_POLL_TIMEOUT_MS - 1)).toBe(false);
    expect(hasPollingExpired(1000, 1000 + ORDER_POLL_TIMEOUT_MS)).toBe(true);
  });
});
