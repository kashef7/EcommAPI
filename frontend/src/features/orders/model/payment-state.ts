export type PaymentStepPhase = 'initiating' | 'ready' | 'not_payable' | 'error' | 'submitted';

export function isOrderNotPayableError(status: number, title: string): boolean {
  if (status !== 409) {
    return false;
  }
  const normalized = title.trim().toLowerCase();
  return normalized === 'order cannot be paid' || normalized === 'payment cannot be paid';
}

export function resolveStripeErrorMessage(
  error: { readonly message?: string } | undefined,
  fallback: string,
): string {
  const message = error?.message?.trim();
  return message && message.length > 0 ? message : fallback;
}
