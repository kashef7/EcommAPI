import { PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import type { JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Banner } from '@/ui/Banner/Banner';
import { Button } from '@/ui/Button/Button';
import { Skeleton } from '@/ui/Skeleton/Skeleton';
import { ORDER_COPY } from '../copy';
import { resolveStripeErrorMessage } from '../model/payment-state';
import styles from './CheckoutView.module.css';

export interface StripePaymentFormProps {
  readonly onPaymentSubmitted: () => void;
}

export function StripePaymentForm({ onPaymentSubmitted }: StripePaymentFormProps) {
  const stripe = useStripe();
  const elements = useElements();

  const [elementReady, setElementReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [cardError, setCardError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  async function handleSubmit(event: JSX.TargetedEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!stripe || !elements || !elementReady || submitting) {
      return;
    }

    setSubmitting(true);
    setCardError(null);

    try {
      const result = await stripe.confirmPayment({
        elements,
        redirect: 'if_required',
      });

      if (!mountedRef.current) {
        return;
      }

      if (result.error) {
        setCardError(resolveStripeErrorMessage(result.error, ORDER_COPY.payment.declinedFallback));
        return;
      }

      onPaymentSubmitted();
    } catch {
      if (mountedRef.current) {
        setCardError(ORDER_COPY.payment.declinedFallback);
      }
    } finally {
      if (mountedRef.current) {
        setSubmitting(false);
      }
    }
  }

  return (
    <form
      class={styles.paymentForm}
      onSubmit={(event) => {
        void handleSubmit(event);
      }}
    >
      {cardError ? (
        <Banner variant="danger" title={ORDER_COPY.payment.errorBannerTitle}>
          {cardError}
        </Banner>
      ) : null}

      {!elementReady ? (
        <div
          class={styles.skeletonStack}
          aria-busy="true"
          aria-label={ORDER_COPY.payment.elementLoadingMessage}
        >
          <Skeleton variant="text" width="45%" />
          <Skeleton variant="block" height="44px" />
          <Skeleton variant="block" height="44px" />
        </div>
      ) : null}

      <div class={elementReady ? styles.paymentElementWrap : styles.paymentElementHidden}>
        <PaymentElement
          onReady={() => {
            if (mountedRef.current) {
              setElementReady(true);
            }
          }}
          onLoadError={() => {
            if (mountedRef.current) {
              setElementReady(true);
              setCardError(ORDER_COPY.payment.elementLoadError);
            }
          }}
        />
      </div>

      <div class={styles.formActions}>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={submitting}
          disabled={!stripe || !elements || !elementReady}
        >
          {submitting ? ORDER_COPY.payment.processingButton : ORDER_COPY.payment.payButton}
        </Button>
      </div>
    </form>
  );
}
