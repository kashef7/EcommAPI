import { LIMITS, validateRequiredText } from '@/core/validation/validators';

export type CheckoutFieldKey = 'address';

export const CHECKOUT_FIELD_ORDER: readonly CheckoutFieldKey[] = ['address'];

export function validateCheckoutAddress(address: string): string | undefined {
  return validateRequiredText(address, 'Delivery address', LIMITS.orderAddressMax);
}
