import { routes } from '@/core/navigation/routes';
import { buttonClassNames } from '@/ui/Button/Button';
import { Card } from '@/ui/Card/Card';
import { EmptyState } from '@/ui/EmptyState/EmptyState';
import { ErrorState } from '@/ui/EmptyState/ErrorState';
import { Skeleton } from '@/ui/Skeleton/Skeleton';
import { ORDER_COPY } from '../copy';
import { useCheckoutPage } from '../hooks/useCheckoutPage';
import { CheckoutAddressStep } from './CheckoutAddressStep';
import { CheckoutPaymentStep } from './CheckoutPaymentStep';
import { CheckoutPreviewStep } from './CheckoutPreviewStep';
import styles from './CheckoutView.module.css';

export interface CheckoutViewProps {
  readonly onCartUpdated?: () => void;
}

function CheckoutPageSkeleton() {
  return (
    <div
      class={`rm-container ${styles.page}`}
      aria-busy="true"
      aria-label={ORDER_COPY.loadingLabel}
    >
      <div class={styles.header}>
        <Skeleton variant="text" width="100px" />
        <Skeleton variant="title" width="180px" />
        <Skeleton variant="text" width="min(360px, 100%)" />
      </div>
      <hr class="rm-ornament rm-ornament--diamond" aria-hidden="true" />
      <Card padding="lg" {...(styles.addressCard ? { class: styles.addressCard } : {})}>
        <div class={styles.skeletonStack}>
          <Skeleton variant="title" width="180px" />
          <Skeleton variant="text" width="80%" />
          <Skeleton variant="block" height="44px" />
          <Skeleton variant="block" height="48px" width="180px" />
        </div>
      </Card>
    </div>
  );
}

export function CheckoutView({ onCartUpdated }: CheckoutViewProps) {
  const {
    access,
    cartStatus,
    cartErrorMessage,
    reloadCart,
    isCartEmpty,
    address,
    addressError,
    addressInputRef,
    feedbackRef,
    formErrors,
    orderIssues,
    preview,
    canPlaceOrder,
    placedOrder,
    paymentPhase,
    paymentClientSecret,
    paymentErrorMessage,
    stripePromise,
    isDarkTheme,
    previewing,
    placingOrder,
    onAddressChange,
    onAddressBlur,
    editAddress,
    requestPreview,
    placeOrder,
    retryPaymentSetup,
    markPaymentSubmitted,
  } = useCheckoutPage(onCartUpdated);

  if (access !== 'allowed' || (cartStatus === 'loading' && !placedOrder && !preview)) {
    return <CheckoutPageSkeleton />;
  }

  if (placedOrder) {
    return (
      <div class={`rm-container ${styles.page}`}>
        <header class={styles.header}>
          <p class="rm-eyebrow">{ORDER_COPY.payment.eyebrow}</p>
          <h1>{ORDER_COPY.payment.title}</h1>
          <p class={styles.subtitle}>{ORDER_COPY.payment.subtitle}</p>
          <hr class="rm-ornament rm-ornament--diamond" aria-hidden="true" />
        </header>

        <CheckoutPaymentStep
          orderId={placedOrder.orderId}
          address={placedOrder.address}
          totalPrice={preview?.totalPrice ?? null}
          phase={paymentPhase}
          clientSecret={paymentClientSecret}
          errorMessage={paymentErrorMessage}
          stripePromise={stripePromise}
          isDarkTheme={isDarkTheme}
          onRetrySetup={retryPaymentSetup}
          onPaymentSubmitted={markPaymentSubmitted}
        />
      </div>
    );
  }

  if (cartStatus === 'error' && !preview) {
    return (
      <div class={`rm-container ${styles.page}`}>
        <ErrorState
          title={ORDER_COPY.loadError.title}
          headingLevel="h1"
          message={cartErrorMessage ?? ORDER_COPY.loadError.title}
          onRetry={reloadCart}
        />
      </div>
    );
  }

  if (isCartEmpty) {
    return (
      <div class={`rm-container ${styles.page}`}>
        <EmptyState
          heading={ORDER_COPY.empty.heading}
          headingLevel="h1"
          message={ORDER_COPY.empty.message}
          action={
            <a
              href={routes.home()}
              class={`${buttonClassNames({ variant: 'primary', size: 'lg' })} ${styles.linkButton}`}
            >
              {ORDER_COPY.empty.actionLabel}
            </a>
          }
        />
      </div>
    );
  }

  return (
    <div class={`rm-container ${styles.page}`}>
      <header class={styles.header}>
        <p class="rm-eyebrow">{ORDER_COPY.eyebrow}</p>
        <h1>{ORDER_COPY.title}</h1>
        <p class={styles.subtitle}>{ORDER_COPY.subtitle}</p>
        <hr class="rm-ornament rm-ornament--diamond" aria-hidden="true" />
      </header>

      {preview ? (
        <CheckoutPreviewStep
          preview={preview}
          canPlaceOrder={canPlaceOrder}
          placingOrder={placingOrder}
          orderIssues={orderIssues}
          formErrors={formErrors}
          feedbackRef={feedbackRef}
          onEditAddress={editAddress}
          onPlaceOrder={() => {
            void placeOrder();
          }}
        />
      ) : (
        <CheckoutAddressStep
          address={address}
          addressError={addressError}
          addressInputRef={addressInputRef}
          formErrors={formErrors}
          submitting={previewing}
          onAddressChange={onAddressChange}
          onAddressBlur={onAddressBlur}
          onSubmit={() => {
            void requestPreview();
          }}
        />
      )}
    </div>
  );
}
