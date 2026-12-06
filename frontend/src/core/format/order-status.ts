export type OrderStatusValue =
  'PendingPayment' | 'Confirmed' | 'InProgress' | 'Delivered' | 'Cancelled';

export type PaymentStatusValue = 'Pending' | 'Paid' | 'Failed' | 'Refunded';

export type CancelledByValue = 'User' | 'Admin' | 'System';

export type StatusTone = 'neutral' | 'success' | 'warning' | 'danger';

export const ALL_ORDER_STATUSES: readonly OrderStatusValue[] = [
  'PendingPayment',
  'Confirmed',
  'InProgress',
  'Delivered',
  'Cancelled',
];

export function getOrderStatusTone(status: OrderStatusValue): StatusTone {
  switch (status) {
    case 'PendingPayment':
      return 'warning';
    case 'Confirmed':
      return 'neutral';
    case 'InProgress':
      return 'warning';
    case 'Delivered':
      return 'success';
    case 'Cancelled':
      return 'danger';
  }
}

export function getPaymentStatusTone(status: PaymentStatusValue): StatusTone {
  switch (status) {
    case 'Pending':
      return 'warning';
    case 'Paid':
      return 'success';
    case 'Failed':
      return 'danger';
    case 'Refunded':
      return 'neutral';
  }
}

export function getNextOrderStatus(status: OrderStatusValue): 'InProgress' | 'Delivered' | null {
  if (status === 'Confirmed') {
    return 'InProgress';
  }
  if (status === 'InProgress') {
    return 'Delivered';
  }
  return null;
}

export function isOrderCancellable(status: OrderStatusValue): boolean {
  return status === 'PendingPayment' || status === 'Confirmed' || status === 'InProgress';
}
