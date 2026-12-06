import { describe, expect, it } from 'vitest';
import { isOrderNotPayableError, resolveStripeErrorMessage } from './payment-state';

describe('payment-state helpers', () => {
  it('recognizes 409 Order Cannot Be Paid and Payment Cannot Be Paid titles', () => {
    expect(isOrderNotPayableError(409, 'Order Cannot Be Paid')).toBe(true);
    expect(isOrderNotPayableError(409, 'Payment Cannot Be Paid')).toBe(true);
    expect(isOrderNotPayableError(409, 'Invalid Cart')).toBe(false);
    expect(isOrderNotPayableError(404, 'Order Cannot Be Paid')).toBe(false);
  });

  it('prefers Stripe error message and falls back cleanly when blank or absent', () => {
    expect(resolveStripeErrorMessage({ message: 'Your card was declined.' }, 'Fallback')).toBe(
      'Your card was declined.',
    );
    expect(resolveStripeErrorMessage({ message: '   ' }, 'Fallback')).toBe('Fallback');
    expect(resolveStripeErrorMessage(undefined, 'Fallback')).toBe('Fallback');
  });
});
