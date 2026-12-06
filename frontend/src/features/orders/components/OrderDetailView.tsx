import { getOrderStatusTone, getPaymentStatusTone } from '@/core/format/order-status';
import { routes } from '@/core/navigation/routes';
import { Badge } from '@/ui/Badge/Badge';
import { Banner } from '@/ui/Banner/Banner';
import { Button, buttonClassNames } from '@/ui/Button/Button';
import { EmptyState } from '@/ui/EmptyState/EmptyState';
import { ErrorState } from '@/ui/EmptyState/ErrorState';
import { Icon } from '@/ui/Icon/Icon';
import { ArrowLeft, ClipboardCheck, RefreshCw } from '@/ui/Icon/icons';
import { Skeleton } from '@/ui/Skeleton/Skeleton';
import { toast } from '@/ui/Toast/toast-store';
import { ORDER_COPY } from '../copy';
import { useOrderDetailPage } from '../hooks/useOrderDetailPage';
import styles from './CustomerOrders.module.css';
import { OrderContinuePaymentCard } from './OrderContinuePaymentCard';
import { OrderDetailContent } from './OrderDetailContent';

function OrderDetailSkeleton() {
  return (
    <div class={styles.skeletonStack} aria-busy="true" aria-label={ORDER_COPY.detail.loadingLabel}>
      <div class={styles.skeletonRowCard}>
        <Skeleton variant="title" width="40%" />
        <Skeleton variant="text" width="75%" />
      </div>
      <div class={styles.layout}>
        <div class={styles.skeletonRowCard}>
          <Skeleton variant="block" height="80px" />
          <Skeleton variant="block" height="80px" />
        </div>
        <div class={styles.skeletonRowCard}>
          <Skeleton variant="text" width="50%" />
          <Skeleton variant="text" width="80%" />
          <Skeleton variant="text" width="60%" />
        </div>
      </div>
    </div>
  );
}

export function OrderDetailView() {
  const {
    access,
    orderId,
    isValidId,
    order,
    status,
    isNotFound,
    errorMessage,
    reload,
    isPolling,
    pollingTimedOut,
    justConfirmed,
    refreshing,
    refreshStatus,
    paymentOpen,
    paymentPhase,
    paymentClientSecret,
    paymentErrorMessage,
    stripePromise,
    isDarkTheme,
    startContinuePayment,
    closeContinuePayment,
    handleContinuePaymentSubmitted,
  } = useOrderDetailPage();

  if (access === 'redirecting') return null;

  return (
    <div class={`rm-container ${styles.page}`}>
      <header class={styles.header}>
        <a href={routes.orders()} class={styles.backLink}>
          <Icon icon={ArrowLeft} size={16} />
          <span>{ORDER_COPY.detail.backToOrders}</span>
        </a>
        <div class={styles.headerTopRow}>
          <div class={styles.headerTitleWrap}>
            <p class="rm-eyebrow">{ORDER_COPY.detail.eyebrow}</p>
            <h1 class={styles.pageTitle}>
              {order
                ? `${ORDER_COPY.detail.titlePrefix} ${order.id}`
                : orderId
                  ? `${ORDER_COPY.detail.titlePrefix} ${orderId}`
                  : ORDER_COPY.detail.eyebrow}
            </h1>
          </div>
          {order ? (
            <div class={styles.headerActions}>
              <div class={styles.badgeGroup}>
                <Badge variant={getOrderStatusTone(order.status)}>
                  {ORDER_COPY.orderStatuses[order.status]}
                </Badge>
                {order.payment ? (
                  <Badge variant={getPaymentStatusTone(order.payment.status)}>
                    {ORDER_COPY.paymentStatuses[order.payment.status]}
                  </Badge>
                ) : (
                  <Badge variant="neutral">{ORDER_COPY.detail.noPayment}</Badge>
                )}
              </div>
              {order.status === 'PendingPayment' && !paymentOpen ? (
                <Button variant="primary" onClick={() => void startContinuePayment()}>
                  {ORDER_COPY.detail.continuePaymentButton}
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      </header>

      {access === 'loading' || (status === 'loading' && !order && isValidId) ? (
        <OrderDetailSkeleton />
      ) : isNotFound ? (
        <EmptyState
          heading={isValidId ? ORDER_COPY.detail.notFoundTitle : ORDER_COPY.detail.missingIdTitle}
          message={
            isValidId ? ORDER_COPY.detail.notFoundMessage : ORDER_COPY.detail.missingIdMessage
          }
          icon={ClipboardCheck}
          action={
            <a
              href={routes.orders()}
              class={`${buttonClassNames({ variant: 'primary' })} ${styles.linkButton}`}
            >
              {ORDER_COPY.detail.backToOrders}
            </a>
          }
        />
      ) : status === 'error' && !order ? (
        <ErrorState
          title={ORDER_COPY.detail.loadErrorTitle}
          message={errorMessage ?? ORDER_COPY.detail.loadErrorTitle}
          retryLabel={ORDER_COPY.detail.retryButton}
          onRetry={reload}
        />
      ) : order ? (
        <>
          {isPolling ? (
            <Banner variant="info" title={ORDER_COPY.detail.pollingBannerTitle}>
              {ORDER_COPY.detail.pollingBannerMessage}
            </Banner>
          ) : pollingTimedOut && order.status === 'PendingPayment' ? (
            <Banner
              variant="warning"
              title={ORDER_COPY.detail.stillProcessingTitle}
              action={
                <Button
                  variant="secondary"
                  loading={refreshing}
                  leadingIcon={<Icon icon={RefreshCw} size={16} />}
                  onClick={() => {
                    void refreshStatus().then((res) => {
                      if (!res.ok && res.errorMessage) {
                        toast.error(res.errorMessage);
                      }
                    });
                  }}
                >
                  {refreshing
                    ? ORDER_COPY.detail.refreshingStatusButton
                    : ORDER_COPY.detail.refreshStatusButton}
                </Button>
              }
            >
              {ORDER_COPY.detail.stillProcessingMessage}
            </Banner>
          ) : justConfirmed && order.status === 'Confirmed' ? (
            <Banner variant="success" title={ORDER_COPY.orderStatuses.Confirmed}>
              {ORDER_COPY.detail.confirmedToast}
            </Banner>
          ) : null}

          {paymentOpen && order.status === 'PendingPayment' ? (
            <OrderContinuePaymentCard
              phase={paymentPhase}
              clientSecret={paymentClientSecret}
              errorMessage={paymentErrorMessage}
              stripePromise={stripePromise}
              isDarkTheme={isDarkTheme}
              onClose={closeContinuePayment}
              onRetrySetup={() => void startContinuePayment()}
              onPaymentSubmitted={handleContinuePaymentSubmitted}
            />
          ) : null}

          <OrderDetailContent order={order} />
        </>
      ) : null}
    </div>
  );
}
