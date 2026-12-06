import { formatDateTime } from '@/core/format/date';
import { formatMoney } from '@/core/format/money';
import type {
  CancelledByValue,
  OrderStatusValue,
  PaymentStatusValue,
} from '@/core/format/order-status';
import { Banner } from '@/ui/Banner/Banner';
import { Card } from '@/ui/Card/Card';
import { ImageWithFallback } from '@/ui/ImageWithFallback/ImageWithFallback';
import { Price } from '@/ui/Price/Price';
import { ORDER_COPY } from '../copy';
import styles from './CustomerOrders.module.css';

export interface CustomerOrderDetailViewModel {
  readonly status: OrderStatusValue;
  readonly total: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly address: string;
  readonly cancelledBy: CancelledByValue | null;
  readonly cancelReason: string | null;
  readonly items: readonly {
    readonly productName: string;
    readonly variantLabel: string;
    readonly imageUrl: string | null;
    readonly unitPrice: number;
    readonly quantity: number;
    readonly lineTotal: number;
  }[];
  readonly payment: {
    readonly status: PaymentStatusValue;
    readonly paidAt: string | null;
  } | null;
}

export interface OrderDetailContentProps {
  readonly order: CustomerOrderDetailViewModel;
}

export function OrderDetailContent({ order }: OrderDetailContentProps) {
  return (
    <>
      {order.status === 'Cancelled' ? (
        <Banner variant="danger" title={ORDER_COPY.detail.cancelledBannerTitle}>
          <div class={styles.cancelMeta}>
            <div>
              <strong>{ORDER_COPY.detail.cancelledByLabel}:</strong>{' '}
              {order.cancelledBy ? ORDER_COPY.cancelledByLabels[order.cancelledBy] : '-'}
            </div>
            <div>
              <strong>{ORDER_COPY.detail.cancelReasonLabel}:</strong>{' '}
              {order.cancelReason && order.cancelReason.trim().length > 0
                ? order.cancelReason
                : ORDER_COPY.detail.noCancelReason}
            </div>
          </div>
        </Banner>
      ) : null}

      <div class={styles.layout}>
        <Card as="section" padding="lg">
          <h2 class={styles.sectionHeading}>{ORDER_COPY.detail.itemsHeading}</h2>
          <ul class={styles.itemList}>
            {order.items.map((item, index) => (
              <li key={`${item.productName}-${item.variantLabel}-${index}`} class={styles.itemRow}>
                <div class={styles.itemThumbFrame}>
                  <ImageWithFallback src={item.imageUrl} alt={item.productName} aspectRatio="4/5" />
                </div>
                <div class={styles.itemInfo}>
                  <span class={styles.itemName}>{item.productName}</span>
                  <span class={styles.itemVariant}>{item.variantLabel}</span>
                  <span class={`rm-tabular ${styles.itemQtyPrice}`}>
                    {formatMoney(item.unitPrice)} x {item.quantity}
                  </span>
                </div>
                <div class={styles.itemTotal}>
                  <Price formatted={formatMoney(item.lineTotal)} size="sm" />
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <aside class={styles.summaryAside}>
          <Card as="section" padding="lg">
            <dl class={styles.detailsList}>
              <div class={styles.detailRow}>
                <dt class={styles.detailLabel}>{ORDER_COPY.detail.placedAtLabel}</dt>
                <dd class={styles.detailValue}>{formatDateTime(order.createdAt)}</dd>
              </div>
              <div class={styles.detailRow}>
                <dt class={styles.detailLabel}>{ORDER_COPY.detail.updatedAtLabel}</dt>
                <dd class={styles.detailValue}>{formatDateTime(order.updatedAt)}</dd>
              </div>
              <div class={styles.detailRow}>
                <dt class={styles.detailLabel}>{ORDER_COPY.detail.addressLabel}</dt>
                <dd class={styles.detailValue}>{order.address}</dd>
              </div>
              <div class={styles.detailRow}>
                <dt class={styles.detailLabel}>{ORDER_COPY.detail.paymentStatusLabel}</dt>
                <dd class={styles.detailValue}>
                  {order.payment
                    ? ORDER_COPY.paymentStatuses[order.payment.status]
                    : ORDER_COPY.detail.noPayment}
                </dd>
              </div>
              {order.payment?.paidAt ? (
                <div class={styles.detailRow}>
                  <dt class={styles.detailLabel}>{ORDER_COPY.detail.paidAtLabel}</dt>
                  <dd class={styles.detailValue}>{formatDateTime(order.payment.paidAt)}</dd>
                </div>
              ) : null}
            </dl>
            <div class={styles.totalSummaryRow}>
              <span class={styles.detailLabel}>{ORDER_COPY.detail.totalLabel}</span>
              <Price formatted={formatMoney(order.total)} size="lg" />
            </div>
          </Card>
        </aside>
      </div>
    </>
  );
}
