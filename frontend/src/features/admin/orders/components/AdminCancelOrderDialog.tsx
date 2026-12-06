import type { JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { PaymentStatusValue } from '@/core/format/order-status';
import { LIMITS } from '@/core/validation/validators';
import { Banner } from '@/ui/Banner/Banner';
import { Button } from '@/ui/Button/Button';
import { Dialog } from '@/ui/Dialog/Dialog';
import { FormField } from '@/ui/Form/FormField';
import { Textarea } from '@/ui/Form/Textarea';
import { ADMIN_ORDERS_COPY } from '../copy';
import { validateCancelOrderReason } from '../model/admin-orders-query';
import styles from './AdminOrdersView.module.css';

export interface AdminCancelOrderDialogProps {
  readonly open: boolean;
  readonly orderId: string | null;
  readonly paymentStatus: PaymentStatusValue | null;
  readonly submitting: boolean;
  readonly serverError: string | null;
  readonly onClose: () => void;
  readonly onConfirm: (reason: string) => Promise<void> | void;
}

export function AdminCancelOrderDialog({
  open,
  orderId,
  paymentStatus,
  submitting,
  serverError,
  onClose,
  onConfirm,
}: AdminCancelOrderDialogProps) {
  const [reason, setReason] = useState('');
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (open) {
      setReason('');
      setFieldError(undefined);
    }
  }, [open, orderId]);

  function submitCancellation() {
    const validationError = validateCancelOrderReason(reason);
    if (validationError) {
      setFieldError(validationError);
      textareaRef.current?.focus();
      return;
    }
    setFieldError(undefined);
    void onConfirm(reason.trim());
  }

  function handleSubmit(event: JSX.TargetedEvent<HTMLFormElement>) {
    event.preventDefault();
    submitCancellation();
  }

  return (
    <Dialog
      open={open}
      title={ADMIN_ORDERS_COPY.cancelDialog.title}
      size="md"
      initialFocusRef={textareaRef}
      onClose={onClose}
      footer={
        <div class={styles.dialogActions}>
          <Button variant="secondary" disabled={submitting} onClick={onClose}>
            {ADMIN_ORDERS_COPY.cancelDialog.keepButton}
          </Button>
          <Button type="button" variant="danger" loading={submitting} onClick={submitCancellation}>
            {ADMIN_ORDERS_COPY.cancelDialog.confirmButton}
          </Button>
        </div>
      }
    >
      <form id="admin-cancel-order-form" class={styles.dialogForm} onSubmit={handleSubmit}>
        {paymentStatus === 'Paid' ? (
          <Banner variant="warning" title={ADMIN_ORDERS_COPY.cancelDialog.paidWarningTitle}>
            {ADMIN_ORDERS_COPY.cancelDialog.paidWarningMessage}
          </Banner>
        ) : null}

        {serverError ? (
          <Banner variant="danger" title={ADMIN_ORDERS_COPY.list.actionErrorTitle}>
            {serverError}
          </Banner>
        ) : null}

        {orderId ? (
          <p class={styles.mutedText}>
            <strong>{ADMIN_ORDERS_COPY.list.columns.order}:</strong> {orderId}
          </p>
        ) : null}

        <FormField
          label={ADMIN_ORDERS_COPY.cancelDialog.reasonLabel}
          required
          {...(fieldError ? { error: fieldError } : {})}
          hint={ADMIN_ORDERS_COPY.cancelDialog.reasonHint(reason.length, LIMITS.cancelReasonMax)}
        >
          {(a11yProps) => (
            <Textarea
              {...a11yProps}
              textareaRef={textareaRef}
              rows={3}
              maxLength={LIMITS.cancelReasonMax}
              placeholder={ADMIN_ORDERS_COPY.cancelDialog.reasonPlaceholder}
              value={reason}
              disabled={submitting}
              onInput={(event) => {
                const nextValue = (event.currentTarget as HTMLTextAreaElement).value;
                setReason(nextValue);
                if (fieldError) {
                  setFieldError(validateCancelOrderReason(nextValue));
                }
              }}
            />
          )}
        </FormField>
      </form>
    </Dialog>
  );
}
