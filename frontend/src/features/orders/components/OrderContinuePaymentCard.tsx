import { Elements } from '@stripe/react-stripe-js';
import type { Stripe, StripeElementsOptions } from '@stripe/stripe-js';
import { useMemo } from 'preact/hooks';
import { Banner } from '@/ui/Banner/Banner';
import { Button } from '@/ui/Button/Button';
import { Card } from '@/ui/Card/Card';
import { Skeleton } from '@/ui/Skeleton/Skeleton';
import { ORDER_COPY } from '../copy';
import type { PaymentStepPhase } from '../model/payment-state';
import styles from './CustomerOrders.module.css';
import { StripePaymentForm } from './StripePaymentForm';

export interface OrderContinuePaymentCardProps {
  readonly phase: PaymentStepPhase;
  readonly clientSecret: string | null;
  readonly errorMessage: string | null;
  readonly stripePromise: Promise<Stripe | null> | null;
  readonly isDarkTheme: boolean;
  readonly onClose: () => void;
  readonly onRetrySetup: () => void;
  readonly onPaymentSubmitted: () => void;
}

export function OrderContinuePaymentCard({
  phase,
  clientSecret,
  errorMessage,
  stripePromise,
  isDarkTheme,
  onClose,
  onRetrySetup,
  onPaymentSubmitted,
}: OrderContinuePaymentCardProps) {
  const elementsOptions = useMemo<StripeElementsOptions | undefined>(() => {
    if (!clientSecret) {
      return undefined;
    }
    return {
      clientSecret,
      appearance: { theme: isDarkTheme ? 'night' : 'stripe' },
    };
  }, [clientSecret, isDarkTheme]);

  return (
    <Card as="section" padding="lg">
      <div class={styles.paymentCardHeader}>
        <div>
          <h2 class={styles.sectionHeading}>{ORDER_COPY.detail.paymentCardHeading}</h2>
          <p class={styles.sectionNote}>{ORDER_COPY.detail.paymentCardSubtitle}</p>
        </div>
        <Button variant="quiet" size="md" onClick={onClose}>
          {ORDER_COPY.detail.hidePaymentButton}
        </Button>
      </div>

      {phase === 'initiating' ? (
        <div
          class={styles.skeletonStack}
          aria-busy="true"
          aria-label={ORDER_COPY.payment.loadingLabel}
        >
          <p class={styles.sectionNote}>{ORDER_COPY.payment.loadingMessage}</p>
          <Skeleton variant="block" height="44px" />
          <Skeleton variant="block" height="44px" />
          <Skeleton variant="block" height="48px" width="160px" />
        </div>
      ) : phase === 'not_payable' ? (
        <Banner variant="warning" title={ORDER_COPY.payment.notPayableTitle}>
          {errorMessage ?? ORDER_COPY.payment.notPayableFallback}
        </Banner>
      ) : phase === 'error' || !stripePromise || !elementsOptions ? (
        <Banner
          variant="danger"
          title={ORDER_COPY.payment.setupErrorTitle}
          action={
            <Button variant="secondary" onClick={onRetrySetup}>
              {ORDER_COPY.payment.retrySetupButton}
            </Button>
          }
        >
          {errorMessage ?? ORDER_COPY.payment.missingClientSecret}
        </Banner>
      ) : (
        <Elements stripe={stripePromise} options={elementsOptions}>
          <StripePaymentForm onPaymentSubmitted={onPaymentSubmitted} />
        </Elements>
      )}
    </Card>
  );
}
