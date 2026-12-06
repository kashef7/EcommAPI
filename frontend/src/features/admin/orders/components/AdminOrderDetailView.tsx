import {
  getNextOrderStatus,
  getOrderStatusTone,
  getPaymentStatusTone,
  isOrderCancellable,
} from '@/core/format/order-status';
import { routes } from '@/core/navigation/routes';
import { Badge } from '@/ui/Badge/Badge';
import { Banner } from '@/ui/Banner/Banner';
import { Button, buttonClassNames } from '@/ui/Button/Button';
import { EmptyState } from '@/ui/EmptyState/EmptyState';
import { ErrorState } from '@/ui/EmptyState/ErrorState';
import { Icon } from '@/ui/Icon/Icon';
import { ArrowLeft, ClipboardCheck } from '@/ui/Icon/icons';
import { Skeleton } from '@/ui/Skeleton/Skeleton';
import { toast } from '@/ui/Toast/toast-store';
import { ADMIN_ORDERS_COPY } from '../copy';
import { useAdminOrderDetailPage } from '../hooks/useAdminOrderDetailPage';
import { AdminCancelOrderDialog } from './AdminCancelOrderDialog';
import { AdminOrderDetailBody } from './AdminOrderDetailBody';
import styles from './AdminOrdersView.module.css';

function AdminOrderDetailSkeleton() {
  return (
    <div
      class={styles.skeletonStack}
      aria-busy="true"
      aria-label={ADMIN_ORDERS_COPY.detail.loadingLabel}
    >
      <div class={styles.skeletonCard}>
        <Skeleton variant="title" width="40%" />
        <Skeleton variant="text" width="70%" />
      </div>
      <div class={styles.layout}>
        <div class={styles.skeletonCard}>
          <Skeleton variant="block" height="80px" />
          <Skeleton variant="block" height="80px" />
        </div>
        <div class={styles.skeletonCard}>
          <Skeleton variant="text" width="55%" />
          <Skeleton variant="text" width="80%" />
        </div>
      </div>
    </div>
  );
}

export function AdminOrderDetailView() {
  const {
    orderId,
    isValidId,
    detail,
    status,
    isNotFound,
    loadErrorMessage,
    reload,
    actionError,
    dismissActionError,
    advancing,
    cancelOpen,
    cancelError,
    cancelling,
    handleAdvance,
    openCancelDialog,
    closeCancelDialog,
    handleConfirmCancel,
  } = useAdminOrderDetailPage();

  const order = detail?.order ?? null;
  const nextStage = order ? getNextOrderStatus(order.status) : null;
  const canCancel = order ? isOrderCancellable(order.status) : false;

  return (
    <div class={styles.page}>
      <header class={styles.header}>
        <a href={routes.adminOrders()} class={styles.backLink}>
          <Icon icon={ArrowLeft} size={16} />
          <span>{ADMIN_ORDERS_COPY.detail.backToOrders}</span>
        </a>
        <div class={styles.headerTopRow}>
          <div class={styles.headerTitleWrap}>
            <p class="rm-eyebrow">{ADMIN_ORDERS_COPY.detail.eyebrow}</p>
            <h1 class={styles.pageTitle}>
              {order
                ? `${ADMIN_ORDERS_COPY.detail.titlePrefix} ${order.id}`
                : orderId
                  ? `${ADMIN_ORDERS_COPY.detail.titlePrefix} ${orderId}`
                  : ADMIN_ORDERS_COPY.detail.eyebrow}
            </h1>
          </div>
          {order ? (
            <div class={styles.headerActions}>
              <div class={styles.badgeGroup}>
                <Badge variant={getOrderStatusTone(order.status)}>
                  {ADMIN_ORDERS_COPY.orderStatuses[order.status]}
                </Badge>
                {order.payment ? (
                  <Badge variant={getPaymentStatusTone(order.payment.status)}>
                    {ADMIN_ORDERS_COPY.paymentStatuses[order.payment.status]}
                  </Badge>
                ) : (
                  <Badge variant="neutral">{ADMIN_ORDERS_COPY.detail.noPayment}</Badge>
                )}
              </div>
              {nextStage ? (
                <Button
                  variant="primary"
                  loading={advancing}
                  disabled={cancelling}
                  onClick={() => {
                    void handleAdvance().then((advancedStage) => {
                      if (advancedStage) {
                        toast.success(
                          ADMIN_ORDERS_COPY.list.advanceSuccessToast(
                            ADMIN_ORDERS_COPY.orderStatuses[advancedStage],
                          ),
                        );
                      }
                    });
                  }}
                >
                  {ADMIN_ORDERS_COPY.advanceLabels[nextStage]}
                </Button>
              ) : null}
              {canCancel ? (
                <Button
                  variant="danger"
                  disabled={advancing || cancelling}
                  onClick={openCancelDialog}
                >
                  {ADMIN_ORDERS_COPY.list.cancelButton}
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      </header>

      {actionError ? (
        <Banner
          variant="danger"
          title={ADMIN_ORDERS_COPY.detail.actionErrorTitle}
          onDismiss={dismissActionError}
        >
          {actionError}
        </Banner>
      ) : null}

      {status === 'loading' && !detail && isValidId ? (
        <AdminOrderDetailSkeleton />
      ) : isNotFound ? (
        <EmptyState
          heading={
            isValidId
              ? ADMIN_ORDERS_COPY.detail.notFoundTitle
              : ADMIN_ORDERS_COPY.detail.missingIdTitle
          }
          message={
            isValidId
              ? ADMIN_ORDERS_COPY.detail.notFoundMessage
              : ADMIN_ORDERS_COPY.detail.missingIdMessage
          }
          icon={ClipboardCheck}
          action={
            <a
              href={routes.adminOrders()}
              class={`${buttonClassNames({ variant: 'primary' })} ${styles.linkButton}`}
            >
              {ADMIN_ORDERS_COPY.detail.backToOrders}
            </a>
          }
        />
      ) : status === 'error' && !detail ? (
        <ErrorState
          title={ADMIN_ORDERS_COPY.detail.loadErrorTitle}
          message={loadErrorMessage ?? ADMIN_ORDERS_COPY.detail.loadErrorTitle}
          retryLabel={ADMIN_ORDERS_COPY.detail.retryButton}
          onRetry={reload}
        />
      ) : detail ? (
        <AdminOrderDetailBody detail={detail} />
      ) : null}

      <AdminCancelOrderDialog
        open={cancelOpen}
        orderId={order?.id ?? null}
        paymentStatus={order?.payment?.status ?? null}
        submitting={cancelling}
        serverError={cancelError}
        onClose={closeCancelDialog}
        onConfirm={async (reason) => {
          const ok = await handleConfirmCancel(reason);
          if (ok) {
            toast.success(ADMIN_ORDERS_COPY.list.cancelSuccessToast);
          }
        }}
      />
    </div>
  );
}
