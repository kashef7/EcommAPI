import type { RefObject } from 'preact';
import { formatMoney } from '@/core/format/money';
import { routes } from '@/core/navigation/routes';
import { Banner } from '@/ui/Banner/Banner';
import { Button, buttonClassNames } from '@/ui/Button/Button';
import { Card } from '@/ui/Card/Card';
import { ImageWithFallback } from '@/ui/ImageWithFallback/ImageWithFallback';
import { Price } from '@/ui/Price/Price';
import { ORDER_COPY } from '../copy';
import type { ParsedOrderValidationIssue } from '../model/order-issues';
import styles from './CheckoutView.module.css';
import { OrderValidationIssuesBanner } from './OrderValidationIssuesBanner';

export interface PreviewOrderItemView {
  readonly productName: string;
  readonly variantLabel: string;
  readonly imageUrl: string | null;
  readonly unitPrice: number;
  readonly quantity: number;
  readonly lineTotal: number;
}

export interface PreviewOrderView {
  readonly address: string;
  readonly items: readonly PreviewOrderItemView[];
  readonly totalPrice: number;
}

export interface CheckoutPreviewStepProps {
  readonly preview: PreviewOrderView;
  readonly canPlaceOrder: boolean;
  readonly placingOrder: boolean;
  readonly orderIssues: readonly ParsedOrderValidationIssue[] | null;
  readonly formErrors: readonly string[];
  readonly feedbackRef: RefObject<HTMLDivElement>;
  readonly onEditAddress: () => void;
  readonly onPlaceOrder: () => void;
}

export function CheckoutPreviewStep({
  preview,
  canPlaceOrder,
  placingOrder,
  orderIssues,
  formErrors,
  feedbackRef,
  onEditAddress,
  onPlaceOrder,
}: CheckoutPreviewStepProps) {
  const totalCount = preview.items.reduce((sum, item) => sum + item.quantity, 0);
  const countText =
    totalCount === 1
      ? ORDER_COPY.previewStep.itemCountSingular
      : ORDER_COPY.previewStep.itemCountPlural(totalCount);

  return (
    <div class={styles.previewWrapper}>
      <div ref={feedbackRef} tabIndex={-1} class={styles.feedbackRegion}>
        {orderIssues && orderIssues.length > 0 ? (
          <OrderValidationIssuesBanner issues={orderIssues} />
        ) : null}

        {formErrors.length > 0 ? (
          <Banner
            variant="danger"
            title={ORDER_COPY.previewStep.errorSummaryTitle}
            action={
              <a
                href={routes.cart()}
                class={`${buttonClassNames({ variant: 'secondary' })} ${styles.linkButton}`}
              >
                {ORDER_COPY.previewStep.returnToCart}
              </a>
            }
          >
            {formErrors.length === 1 ? (
              <span>{formErrors[0]}</span>
            ) : (
              <ul class={styles.errorList}>
                {formErrors.map((message) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
            )}
          </Banner>
        ) : null}
      </div>

      <div class={styles.layout}>
        <div class={styles.stack}>
          <Card as="section" padding="lg">
            <div class={styles.cardHeaderRow}>
              <h2>{ORDER_COPY.previewStep.addressHeading}</h2>
              <Button variant="secondary" disabled={placingOrder} onClick={onEditAddress}>
                {ORDER_COPY.previewStep.editAddressButton}
              </Button>
            </div>
            <p class={styles.confirmedAddress}>{preview.address}</p>
          </Card>

          <Card as="section" padding="lg">
            <div class={styles.cardHeaderRow}>
              <h2>{ORDER_COPY.previewStep.itemsHeading}</h2>
              <span class={`rm-tabular ${styles.itemCountMeta}`}>{countText}</span>
            </div>

            <ul class={styles.previewItemsList}>
              {preview.items.map((item, idx) => (
                <li
                  key={`${item.productName}-${item.variantLabel}-${idx}`}
                  class={styles.previewItemRow}
                >
                  <div class={styles.previewThumb}>
                    <ImageWithFallback
                      src={item.imageUrl}
                      alt={item.productName}
                      aspectRatio="4/5"
                      fallbackText={ORDER_COPY.previewStep.noImageFallback}
                    />
                  </div>

                  <div class={styles.previewItemInfo}>
                    <p class={styles.previewItemName}>{item.productName}</p>
                    {item.variantLabel ? (
                      <p class={styles.previewItemVariant}>{item.variantLabel}</p>
                    ) : null}
                    <p class={`rm-tabular ${styles.previewItemMeta}`}>
                      {ORDER_COPY.previewStep.unitPriceEach(formatMoney(item.unitPrice))} &middot;{' '}
                      {ORDER_COPY.previewStep.quantityLabel(item.quantity)}
                    </p>
                  </div>

                  <div class={styles.previewItemTotal}>
                    <Price formatted={formatMoney(item.lineTotal)} size="md" />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <aside class={styles.summaryAside} aria-label={ORDER_COPY.previewStep.summaryHeading}>
          <Card padding="lg" {...(styles.summaryCard ? { class: styles.summaryCard } : {})}>
            <h2 class={styles.summaryHeading}>{ORDER_COPY.previewStep.summaryHeading}</h2>

            <div class={styles.summaryMetaRow}>
              <span>{ORDER_COPY.previewStep.itemsLabel}</span>
              <span class="rm-tabular">{countText}</span>
            </div>

            <div class={styles.summaryTotalRow}>
              <span class={styles.summaryTotalLabel}>{ORDER_COPY.previewStep.totalLabel}</span>
              <Price formatted={formatMoney(preview.totalPrice)} size="lg" />
            </div>

            <p class={styles.reassuranceNote}>{ORDER_COPY.previewStep.reassuranceNote}</p>

            <div class={styles.summaryActions}>
              <Button
                variant="primary"
                size="lg"
                fullWidth
                loading={placingOrder}
                disabled={!canPlaceOrder}
                onClick={onPlaceOrder}
              >
                {placingOrder
                  ? ORDER_COPY.previewStep.placingOrderButton
                  : ORDER_COPY.previewStep.placeOrderButton}
              </Button>

              <a
                href={routes.cart()}
                class={`${buttonClassNames({ variant: 'quiet', fullWidth: true })} ${styles.linkButton}`}
              >
                {ORDER_COPY.previewStep.returnToCart}
              </a>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
