import { routes } from '@/core/navigation/routes';
import { buttonClassNames } from '@/ui/Button/Button';
import { Card } from '@/ui/Card/Card';
import { Icon } from '@/ui/Icon/Icon';
import { CircleCheck } from '@/ui/Icon/icons';
import { ORDER_COPY } from '../copy';
import styles from './CheckoutView.module.css';

export interface PlacedOrderView {
  readonly orderId: string;
  readonly address: string;
}

export interface CheckoutConfirmationProps {
  readonly order: PlacedOrderView;
}

export function CheckoutConfirmation({ order }: CheckoutConfirmationProps) {
  return (
    <Card
      as="section"
      padding="lg"
      {...(styles.confirmationCard ? { class: styles.confirmationCard } : {})}
    >
      <div class={styles.confirmationIconWrap}>
        <Icon icon={CircleCheck} size={24} />
      </div>

      <p class="rm-eyebrow">{ORDER_COPY.confirmation.eyebrow}</p>
      <h1>{ORDER_COPY.confirmation.title}</h1>
      <p class={styles.confirmationLead}>{ORDER_COPY.confirmation.message}</p>

      <hr class="rm-ornament rm-ornament--diamond" aria-hidden="true" />

      <dl class={styles.confirmationDetails}>
        <div class={styles.detailRow}>
          <dt class={styles.detailLabel}>{ORDER_COPY.confirmation.orderIdLabel}</dt>
          <dd class={`rm-tabular ${styles.detailValue}`}>{order.orderId}</dd>
        </div>

        <div class={styles.detailRow}>
          <dt class={styles.detailLabel}>{ORDER_COPY.confirmation.addressLabel}</dt>
          <dd class={styles.detailValue}>{order.address}</dd>
        </div>

        <div class={styles.detailRow}>
          <dt class={styles.detailLabel}>{ORDER_COPY.confirmation.statusLabel}</dt>
          <dd class={styles.detailValue}>{ORDER_COPY.confirmation.statusValue}</dd>
        </div>
      </dl>

      <div class={styles.confirmationActions}>
        <a
          href={routes.home()}
          class={`${buttonClassNames({ variant: 'primary', size: 'lg' })} ${styles.linkButton}`}
        >
          {ORDER_COPY.confirmation.continueShopping}
        </a>
      </div>
    </Card>
  );
}
