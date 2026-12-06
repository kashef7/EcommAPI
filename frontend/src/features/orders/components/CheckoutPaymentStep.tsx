import { Elements } from '@stripe/react-stripe-js';
import type { Stripe, StripeElementsOptions } from '@stripe/stripe-js';
import { useMemo } from 'preact/hooks';
import { formatMoney } from '@/core/format/money';
import { routes } from '@/core/navigation/routes';
import { Banner } from '@/ui/Banner/Banner';
import { Button, buttonClassNames } from '@/ui/Button/Button';
import { Card } from '@/ui/Card/Card';
import { Price } from '@/ui/Price/Price';
import { Skeleton } from '@/ui/Skeleton/Skeleton';
import { ORDER_COPY } from '../copy';
import type { PaymentStepPhase } from '../model/payment-state';
import styles from './CheckoutView.module.css';
import { StripePaymentForm } from './StripePaymentForm';

export interface CheckoutPaymentStepProps {
  readonly orderId: string;
  readonly address: string;
  readonly totalPrice: number | null;
  readonly phase: PaymentStepPhase;
  readonly clientSecret: string | null;
  readonly errorMessage: string | null;
  readonly stripePromise: Promise<Stripe | null> | null;
  readonly isDarkTheme: boolean;
  readonly onRetrySetup: () => void;
  readonly onPaymentSubmitted: () => void;
}

export function CheckoutPaymentStep({
  orderId,
  address,
  totalPrice,
  phase,
  clientSecret,
  errorMessage,
  stripePromise,
  isDarkTheme,
  onRetrySetup,
  onPaymentSubmitted,
}: CheckoutPaymentStepProps) {
  const elementsOptions = useMemo<StripeElementsOptions | undefined>(() => {
    if (!clientSecret) {
      return undefined;
    }
    return {
      clientSecret,
      appearance: {
        theme: isDarkTheme ? 'night' : 'stripe',
      },
    };
  }, [clientSecret, isDarkTheme]);

  return (
    <div class={styles.paymentLayout}>
      <Card as="section" padding="lg">
        <h2 class={styles.sectionHeading}>{ORDER_COPY.payment.formHeading}</h2>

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
          <Banner
            variant="warning"
            title={ORDER_COPY.payment.notPayableTitle}
            action={
              <a
                href={routes.home()}
                class={`${buttonClassNames({ variant: 'primary' })} ${styles.linkButton}`}
              >
                {ORDER_COPY.payment.continueShopping}
              </a>
            }
          >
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

      <aside class={styles.summaryAside} aria-label={ORDER_COPY.payment.orderSummaryHeading}>
        <Card padding="lg" {...(styles.summaryCard ? { class: styles.summaryCard } : {})}>
          <h2 class={styles.summaryHeading}>{ORDER_COPY.payment.orderSummaryHeading}</h2>

          <dl class={styles.confirmationDetails}>
            <div class={styles.detailRow}>
              <dt class={styles.detailLabel}>{ORDER_COPY.payment.orderIdLabel}</dt>
              <dd class={`rm-tabular ${styles.detailValue}`}>{orderId}</dd>
            </div>

            <div class={styles.detailRow}>
              <dt class={styles.detailLabel}>{ORDER_COPY.payment.addressLabel}</dt>
              <dd class={styles.detailValue}>{address}</dd>
            </div>

            {totalPrice !== null ? (
              <div class={styles.detailRow}>
                <dt class={styles.detailLabel}>{ORDER_COPY.payment.totalLabel}</dt>
                <dd class={styles.detailValue}>
                  <Price formatted={formatMoney(totalPrice)} size="lg" />
                </dd>
              </div>
            ) : null}
          </dl>
        </Card>
      </aside>
    </div>
  );
}
