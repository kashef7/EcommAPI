import { formatDateTime } from '@/core/format/date';
import { formatMoney } from '@/core/format/money';
import {
  getNextOrderStatus,
  getOrderStatusTone,
  getPaymentStatusTone,
  isOrderCancellable,
  type OrderStatusValue,
  type PaymentStatusValue,
} from '@/core/format/order-status';
import { routes } from '@/core/navigation/routes';
import { Badge } from '@/ui/Badge/Badge';
import { Button, buttonClassNames } from '@/ui/Button/Button';
import { Price } from '@/ui/Price/Price';
import { ADMIN_ORDERS_COPY } from '../copy';
import styles from './AdminOrdersView.module.css';

export interface AdminOrderRowViewModel {
  readonly id: string;
  readonly status: OrderStatusValue;
  readonly total: number;
  readonly createdAt: string;
  readonly itemCount: number;
  readonly paymentStatus: PaymentStatusValue | null;
  readonly customerEmail: string;
  readonly customerName: string;
}

export interface AdminOrdersTableProps {
  readonly orders: readonly AdminOrderRowViewModel[];
  readonly busyOrderId: string | null;
  readonly onAdvanceOrder: (order: AdminOrderRowViewModel) => void;
  readonly onRequestCancel: (order: AdminOrderRowViewModel) => void;
}

export function AdminOrdersTable({
  orders,
  busyOrderId,
  onAdvanceOrder,
  onRequestCancel,
}: AdminOrdersTableProps) {
  const cols = ADMIN_ORDERS_COPY.list.columns;

  return (
    <div class={styles.tableWrap}>
      <table class={styles.table}>
        <caption>{ADMIN_ORDERS_COPY.list.tableCaption}</caption>
        <thead>
          <tr>
            <th scope="col">{cols.order}</th>
            <th scope="col">{cols.customer}</th>
            <th scope="col">{cols.placed}</th>
            <th scope="col">{cols.items}</th>
            <th scope="col">{cols.status}</th>
            <th scope="col">{cols.payment}</th>
            <th scope="col">{cols.total}</th>
            <th scope="col" class={styles.actionsHeader}>
              {cols.actions}
            </th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => {
            const nextStage = getNextOrderStatus(order.status);
            const canCancel = isOrderCancellable(order.status);
            const isBusy = busyOrderId === order.id;

            return (
              <tr key={order.id} class={styles.row}>
                <td class={styles.cell} data-label={cols.order}>
                  <a href={routes.adminOrderDetail(order.id)} class={styles.orderIdLink}>
                    {order.id}
                  </a>
                </td>
                <td class={styles.cell} data-label={cols.customer}>
                  <div class={styles.customerStack}>
                    <span class={styles.customerName}>{order.customerName}</span>
                    <span class={styles.customerEmail}>{order.customerEmail}</span>
                  </div>
                </td>
                <td class={styles.cell} data-label={cols.placed}>
                  <span class={styles.mutedText}>{formatDateTime(order.createdAt)}</span>
                </td>
                <td class={styles.cell} data-label={cols.items}>
                  <span class={styles.mutedText}>
                    {ADMIN_ORDERS_COPY.list.itemCount(order.itemCount)}
                  </span>
                </td>
                <td class={styles.cell} data-label={cols.status}>
                  <Badge variant={getOrderStatusTone(order.status)}>
                    {ADMIN_ORDERS_COPY.orderStatuses[order.status]}
                  </Badge>
                </td>
                <td class={styles.cell} data-label={cols.payment}>
                  {order.paymentStatus ? (
                    <Badge variant={getPaymentStatusTone(order.paymentStatus)}>
                      {ADMIN_ORDERS_COPY.paymentStatuses[order.paymentStatus]}
                    </Badge>
                  ) : (
                    <Badge variant="neutral">{ADMIN_ORDERS_COPY.list.noPayment}</Badge>
                  )}
                </td>
                <td class={styles.cell} data-label={cols.total}>
                  <Price formatted={formatMoney(order.total)} size="sm" />
                </td>
                <td class={`${styles.cell} ${styles.actionsCell}`} data-label={cols.actions}>
                  <div class={styles.actionsGroup}>
                    <a
                      href={routes.adminOrderDetail(order.id)}
                      class={`${buttonClassNames({ variant: 'secondary', size: 'md' })} ${styles.linkButton}`}
                    >
                      {ADMIN_ORDERS_COPY.list.viewButton}
                    </a>
                    {nextStage ? (
                      <Button
                        variant="primary"
                        size="md"
                        disabled={busyOrderId !== null}
                        loading={isBusy}
                        onClick={() => onAdvanceOrder(order)}
                      >
                        {ADMIN_ORDERS_COPY.advanceLabels[nextStage]}
                      </Button>
                    ) : null}
                    {canCancel ? (
                      <Button
                        variant="secondary"
                        size="md"
                        class={styles.cancelBtn}
                        disabled={busyOrderId !== null}
                        onClick={() => onRequestCancel(order)}
                      >
                        {ADMIN_ORDERS_COPY.list.cancelButton}
                      </Button>
                    ) : null}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
