import type { JSX, RefObject } from 'preact';
import { routes } from '@/core/navigation/routes';
import { LIMITS } from '@/core/validation/validators';
import { Banner } from '@/ui/Banner/Banner';
import { Button, buttonClassNames } from '@/ui/Button/Button';
import { Card } from '@/ui/Card/Card';
import { FormField } from '@/ui/Form/FormField';
import { Input } from '@/ui/Form/Input';
import { ORDER_COPY } from '../copy';
import styles from './CheckoutView.module.css';

export interface CheckoutAddressStepProps {
  readonly address: string;
  readonly addressError: string | undefined;
  readonly addressInputRef: RefObject<HTMLInputElement>;
  readonly formErrors: readonly string[];
  readonly submitting: boolean;
  readonly onAddressChange: (value: string) => void;
  readonly onAddressBlur: () => void;
  readonly onSubmit: () => void;
}

export function CheckoutAddressStep({
  address,
  addressError,
  addressInputRef,
  formErrors,
  submitting,
  onAddressChange,
  onAddressBlur,
  onSubmit,
}: CheckoutAddressStepProps) {
  function handleSubmit(event: JSX.TargetedEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <Card as="section" padding="lg" {...(styles.addressCard ? { class: styles.addressCard } : {})}>
      <h2 class={styles.sectionHeading}>{ORDER_COPY.addressStep.heading}</h2>
      <p class={styles.sectionNote}>{ORDER_COPY.addressStep.description}</p>

      <form class={styles.form} noValidate onSubmit={handleSubmit}>
        {formErrors.length > 0 ? (
          <Banner variant="danger" title={ORDER_COPY.addressStep.errorSummaryTitle}>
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

        <FormField
          label={ORDER_COPY.addressStep.fieldLabel}
          hint={ORDER_COPY.addressStep.fieldHint(address.length, LIMITS.orderAddressMax)}
          {...(addressError ? { error: addressError } : {})}
          required
        >
          <Input
            type="text"
            name="address"
            autoComplete="street-address"
            maxLength={LIMITS.orderAddressMax}
            placeholder={ORDER_COPY.addressStep.fieldPlaceholder}
            value={address}
            readOnly={submitting}
            inputRef={addressInputRef}
            onInput={(event) => onAddressChange(event.currentTarget.value)}
            onBlur={onAddressBlur}
          />
        </FormField>

        <div class={styles.formActions}>
          <Button type="submit" variant="primary" size="lg" loading={submitting}>
            {submitting
              ? ORDER_COPY.addressStep.previewingButton
              : ORDER_COPY.addressStep.previewButton}
          </Button>
          <a
            href={routes.cart()}
            class={`${buttonClassNames({ variant: 'quiet' })} ${styles.linkButton}`}
          >
            {ORDER_COPY.addressStep.backToCart}
          </a>
        </div>
      </form>
    </Card>
  );
}
