import { formatDateTime } from '@/core/format/date';
import { formatMoney } from '@/core/format/money';
import { getOrderStatusTone, getPaymentStatusTone } from '@/core/format/order-status';
import { routes } from '@/core/navigation/routes';
import { Badge } from '@/ui/Badge/Badge';
import { buttonClassNames } from '@/ui/Button/Button';
import { EmptyState } from '@/ui/EmptyState/EmptyState';
import { ErrorState } from '@/ui/EmptyState/ErrorState';
import { ClipboardCheck } from '@/ui/Icon/icons';
import { Pagination } from '@/ui/Pagination/Pagination';
import { Price } from '@/ui/Price/Price';
import { Skeleton } from '@/ui/Skeleton/Skeleton';
import { ORDER_COPY } from '../copy';
import { useMyOrdersPage } from '../hooks/useMyOrdersPage';
import styles from './CustomerOrders.module.css';

function MyOrdersSkeleton() {
  return (
    <div
      class={styles.skeletonStack}
      aria-busy="true"
      aria-label={ORDER_COPY.myOrders.loadingLabel}
    >
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} class={styles.skeletonRowCard}>
          <Skeleton variant="text" width="38%" />
          <Skeleton variant="text" width="62%" />
          <Skeleton variant="text" width="24%" />
        </div>
      ))}
    </div>
  );
}

export function MyOrdersView() {
  const { access, page, ordersResource, errorMessage, setPage } = useMyOrdersPage();
  if (access === 'redirecting') return null;

  const data = ordersResource.data;
  const cols = ORDER_COPY.myOrders.columns;

  return (
    <div class={`rm-container ${styles.page}`}>
      <header class={styles.header}>
        <p class="rm-eyebrow">{ORDER_COPY.myOrders.eyebrow}</p>
        <h1 class={styles.pageTitle}>{ORDER_COPY.myOrders.title}</h1>
        <p class={styles.subtitle}>{ORDER_COPY.myOrders.subtitle}</p>
      </header>

      {access === 'loading' || (ordersResource.status === 'loading' && !data) ? (
        <MyOrdersSkeleton />
      ) : ordersResource.status === 'error' && !data ? (
        <ErrorState
          title={ORDER_COPY.myOrders.loadErrorTitle}
          message={errorMessage ?? ORDER_COPY.myOrders.loadErrorTitle}
          retryLabel={ORDER_COPY.myOrders.retryButton}
          onRetry={ordersResource.reload}
        />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          heading={ORDER_COPY.myOrders.emptyTitle}
          message={ORDER_COPY.myOrders.emptyDescription}
          icon={ClipboardCheck}
          action={
            <a
              href={routes.home()}
              class={`${buttonClassNames({ variant: 'primary' })} ${styles.linkButton}`}
            >
              {ORDER_COPY.myOrders.emptyAction}
            </a>
          }
        />
      ) : (
        <>
          <div class={styles.tableWrap}>
            <table class={styles.table}>
              <caption>{ORDER_COPY.myOrders.tableCaption}</caption>
              <thead>
                <tr>
                  <th scope="col">{cols.order}</th>
                  <th scope="col">{cols.placed}</th>
                  <th scope="col">{cols.items}</th>
                  <th scope="col">{cols.status}</th>
                  <th scope="col">{cols.payment}</th>
                  <th scope="col">{cols.total}</th>
                  <th scope="col" class={styles.actionsHeader}>
                    {cols.action}
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((order) => (
                  <tr key={order.id} class={styles.row}>
                    <td class={styles.cell} data-label={cols.order}>
                      <a href={routes.orderDetail(order.id)} class={styles.orderIdLink}>
                        {order.id}
                      </a>
                    </td>
                    <td class={styles.cell} data-label={cols.placed}>
                      <span class={styles.mutedText}>{formatDateTime(order.createdAt)}</span>
                    </td>
                    <td class={styles.cell} data-label={cols.items}>
                      <span class={styles.mutedText}>
                        {ORDER_COPY.myOrders.itemCount(order.itemCount)}
                      </span>
                    </td>
                    <td class={styles.cell} data-label={cols.status}>
                      <Badge variant={getOrderStatusTone(order.status)}>
                        {ORDER_COPY.orderStatuses[order.status]}
                      </Badge>
                    </td>
                    <td class={styles.cell} data-label={cols.payment}>
                      {order.paymentStatus ? (
                        <Badge variant={getPaymentStatusTone(order.paymentStatus)}>
                          {ORDER_COPY.paymentStatuses[order.paymentStatus]}
                        </Badge>
                      ) : (
                        <Badge variant="neutral">{ORDER_COPY.myOrders.noPayment}</Badge>
                      )}
                    </td>
                    <td class={styles.cell} data-label={cols.total}>
                      <Price formatted={formatMoney(order.total)} size="sm" />
                    </td>
                    <td class={`${styles.cell} ${styles.actionsCell}`} data-label={cols.action}>
                      <a
                        href={routes.orderDetail(order.id)}
                        class={`${buttonClassNames({ variant: 'secondary', size: 'md' })} ${styles.linkButton}`}
                      >
                        {ORDER_COPY.myOrders.viewOrder}
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div class={styles.paginationWrap}>
            <Pagination page={page} totalPages={data.totalPages} onPageChange={setPage} />
          </div>
        </>
      )}
    </div>
  );
}
