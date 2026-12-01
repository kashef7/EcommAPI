import { formatMoney } from '@/core/format/money';
import { routes } from '@/core/navigation/routes';
import { Banner } from '@/ui/Banner/Banner';
import { buttonClassNames } from '@/ui/Button/Button';
import { ORDER_COPY } from '../copy';
import {
  formatOrderIssueHeading,
  type ParsedIssueDetail,
  type ParsedOrderValidationIssue,
} from '../model/order-issues';
import styles from './CheckoutView.module.css';

export interface OrderValidationIssuesBannerProps {
  readonly issues: readonly ParsedOrderValidationIssue[];
}

function formatIssueDetail(detail: ParsedIssueDetail): string {
  switch (detail.kind) {
    case 'unavailable':
      return ORDER_COPY.issues.unavailable;
    case 'out-of-stock':
      return ORDER_COPY.issues.outOfStock;
    case 'insufficient-stock':
      if (detail.availableQuantity !== null && detail.requestedQuantity !== null) {
        return ORDER_COPY.issues.insufficientStockWithRequest(
          detail.availableQuantity,
          detail.requestedQuantity,
        );
      }
      if (detail.availableQuantity !== null) {
        return ORDER_COPY.issues.insufficientStockAvailableOnly(detail.availableQuantity);
      }
      return ORDER_COPY.issues.insufficientStockGeneric;
    case 'price-changed':
      if (detail.oldPrice !== null && detail.newPrice !== null) {
        return ORDER_COPY.issues.priceChanged(
          formatMoney(detail.oldPrice),
          formatMoney(detail.newPrice),
        );
      }
      return ORDER_COPY.issues.priceChangedGeneric;
    case 'fallback':
      return detail.message;
  }
}

export function OrderValidationIssuesBanner({ issues }: OrderValidationIssuesBannerProps) {
  return (
    <Banner
      variant="danger"
      title={ORDER_COPY.issues.title}
      action={
        <a
          href={routes.cart()}
          class={`${buttonClassNames({ variant: 'secondary' })} ${styles.linkButton}`}
        >
          {ORDER_COPY.issues.returnToCart}
        </a>
      }
    >
      <div class={styles.issuesBody}>
        <p>{ORDER_COPY.issues.intro}</p>
        <ul class={styles.issuesList}>
          {issues.map((issue) => (
            <li key={issue.key} class={styles.issueItem}>
              <div class={styles.issueProductName}>
                {formatOrderIssueHeading(issue.productName, issue.variantLabel)}
              </div>
              <ul class={styles.issueDetailsList}>
                {issue.details.map((detail, idx) => (
                  <li key={`${issue.key}-${detail.kind}-${idx}`}>{formatIssueDetail(detail)}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </Banner>
  );
}
