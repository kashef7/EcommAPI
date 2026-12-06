import { describe, expect, it } from 'vitest';
import {
  ALL_ORDER_STATUSES,
  getNextOrderStatus,
  getOrderStatusTone,
  getPaymentStatusTone,
  isOrderCancellable,
} from './order-status';

describe('order-status helpers', () => {
  it('lists all five order statuses', () => {
    expect(ALL_ORDER_STATUSES).toEqual([
      'PendingPayment',
      'Confirmed',
      'InProgress',
      'Delivered',
      'Cancelled',
    ]);
  });

  it('maps order and payment statuses to semantic tones', () => {
    expect(getOrderStatusTone('PendingPayment')).toBe('warning');
    expect(getOrderStatusTone('Confirmed')).toBe('neutral');
    expect(getOrderStatusTone('InProgress')).toBe('warning');
    expect(getOrderStatusTone('Delivered')).toBe('success');
    expect(getOrderStatusTone('Cancelled')).toBe('danger');

    expect(getPaymentStatusTone('Pending')).toBe('warning');
    expect(getPaymentStatusTone('Paid')).toBe('success');
    expect(getPaymentStatusTone('Failed')).toBe('danger');
    expect(getPaymentStatusTone('Refunded')).toBe('neutral');
  });

  it('computes valid next stages and cancellability rules', () => {
    expect(getNextOrderStatus('PendingPayment')).toBeNull();
    expect(getNextOrderStatus('Confirmed')).toBe('InProgress');
    expect(getNextOrderStatus('InProgress')).toBe('Delivered');
    expect(getNextOrderStatus('Delivered')).toBeNull();
    expect(getNextOrderStatus('Cancelled')).toBeNull();

    expect(isOrderCancellable('PendingPayment')).toBe(true);
    expect(isOrderCancellable('Confirmed')).toBe(true);
    expect(isOrderCancellable('InProgress')).toBe(true);
    expect(isOrderCancellable('Delivered')).toBe(false);
    expect(isOrderCancellable('Cancelled')).toBe(false);
  });
});
