import type { Stripe } from '@stripe/stripe-js';
import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { getCart } from '@/api/cart.api';
import { createOrder, initiateOrderPayment, previewOrder } from '@/api/orders.api';
import type { CreatedOrderResponse, OrderPreview } from '@/api/types';
import { env } from '@/config/env';
import { usePageAccess } from '@/core/auth/usePageAccess';
import { useMutation, useResource } from '@/core/data/useResource';
import { isApiError } from '@/core/http/api-error';
import { toUserMessage } from '@/core/http/error-messages';
import { mapFieldErrors } from '@/core/http/problem-details';
import { routes } from '@/core/navigation/routes';
import { setFlashToast } from '@/core/storage/safe-storage';
import { isDarkMode } from '@/core/theme/theme';
import { ORDER_COPY } from '../copy';
import { CHECKOUT_FIELD_ORDER, validateCheckoutAddress } from '../model/checkout-validation';
import { type ParsedOrderValidationIssue, parseOrderValidationIssues } from '../model/order-issues';
import { isOrderNotPayableError, type PaymentStepPhase } from '../model/payment-state';
import { getStripeClientPromise } from './stripe-client';

function hasErrorTitle(error: unknown, expectedTitle: string): boolean {
  return (
    isApiError(error) && error.title.trim().toLowerCase() === expectedTitle.trim().toLowerCase()
  );
}

export function useCheckoutPage(onCartUpdated?: () => void) {
  const access = usePageAccess('authenticated');
  const cartResource = useResource(access === 'allowed' ? 'checkout:cart' : null, getCart, {
    enabled: access === 'allowed',
  });

  const [address, setAddress] = useState('');
  const [addressError, setAddressError] = useState<string | undefined>(undefined);
  const [formErrors, setFormErrors] = useState<readonly string[]>([]);
  const [orderIssues, setOrderIssues] = useState<readonly ParsedOrderValidationIssue[] | null>(
    null,
  );
  const [preview, setPreview] = useState<OrderPreview | null>(null);
  const [previewAddress, setPreviewAddress] = useState<string | null>(null);
  const [cartBecameEmpty, setCartBecameEmpty] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<CreatedOrderResponse | null>(null);
  const [paymentPhase, setPaymentPhase] = useState<PaymentStepPhase>('initiating');
  const [paymentClientSecret, setPaymentClientSecret] = useState<string | null>(null);
  const [paymentErrorMessage, setPaymentErrorMessage] = useState<string | null>(null);
  const [stripePromise, setStripePromise] = useState<Promise<Stripe | null> | null>(null);

  const addressInputRef = useRef<HTMLInputElement | null>(null);
  const feedbackRef = useRef<HTMLDivElement | null>(null);
  const focusTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const paymentSeqRef = useRef(0);
  const onCartUpdatedRef = useRef(onCartUpdated);
  onCartUpdatedRef.current = onCartUpdated;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
      }
    };
  }, []);

  const scheduleFocus = useCallback((target: () => HTMLElement | null, scrollNearest = false) => {
    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
    }
    focusTimerRef.current = window.setTimeout(() => {
      focusTimerRef.current = null;
      const el = target();
      if (!el) {
        return;
      }
      el.focus();
      if (scrollNearest && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ block: 'nearest' });
      }
    }, 0);
  }, []);

  const previewMutation = useMutation((addr: string) => previewOrder({ address: addr }));
  const placeOrderMutation = useMutation((addr: string) => createOrder({ address: addr }));

  const initiatePayment = useCallback(async (orderId: string): Promise<void> => {
    const seq = ++paymentSeqRef.current;
    setPaymentPhase('initiating');
    setPaymentErrorMessage(null);
    setPaymentClientSecret(null);

    const publishableKey = env.stripePublishableKey;
    if (!publishableKey) {
      setPaymentPhase('error');
      setPaymentErrorMessage(ORDER_COPY.payment.missingPublishableKey);
      return;
    }

    setStripePromise(getStripeClientPromise(publishableKey));

    try {
      const initiated = await initiateOrderPayment(orderId);
      if (!mountedRef.current || seq !== paymentSeqRef.current) {
        return;
      }
      if (!initiated.clientSecret) {
        setPaymentPhase('error');
        setPaymentErrorMessage(ORDER_COPY.payment.missingClientSecret);
        return;
      }
      setPaymentClientSecret(initiated.clientSecret);
      setPaymentPhase('ready');
    } catch (err: unknown) {
      if (!mountedRef.current || seq !== paymentSeqRef.current) {
        return;
      }
      const message = toUserMessage(err);
      if (isApiError(err) && isOrderNotPayableError(err.status, err.title)) {
        setPaymentPhase('not_payable');
        setPaymentErrorMessage(message || ORDER_COPY.payment.notPayableFallback);
      } else {
        setPaymentPhase('error');
        setPaymentErrorMessage(message);
      }
    }
  }, []);

  const retryPaymentSetup = useCallback(() => {
    if (!placedOrder) {
      return;
    }
    void initiatePayment(placedOrder.orderId);
  }, [initiatePayment, placedOrder]);

  const markPaymentSubmitted = useCallback(() => {
    setPaymentPhase('submitted');
    setFlashToast({ variant: 'success', message: ORDER_COPY.payment.submittedToast });
    if (placedOrder && typeof window !== 'undefined') {
      window.location.assign(routes.orderDetail(placedOrder.orderId, true));
    }
  }, [placedOrder]);

  const handleAddressChange = useCallback(
    (nextAddress: string) => {
      setAddress(nextAddress);
      if (addressError !== undefined) {
        setAddressError(validateCheckoutAddress(nextAddress));
      }
      if (formErrors.length > 0) {
        setFormErrors([]);
      }
      if (orderIssues !== null) {
        setOrderIssues(null);
      }
      // Modifying the address after a preview requires generating a fresh preview.
      if (preview !== null || previewAddress !== null) {
        setPreview(null);
        setPreviewAddress(null);
      }
    },
    [addressError, formErrors.length, orderIssues, preview, previewAddress],
  );

  const handleAddressBlur = useCallback(() => {
    setAddressError(validateCheckoutAddress(address));
  }, [address]);

  const editAddress = useCallback(() => {
    if (placeOrderMutation.submitting || previewMutation.submitting || placedOrder !== null) {
      return;
    }
    setPreview(null);
    setPreviewAddress(null);
    setOrderIssues(null);
    setFormErrors([]);
    scheduleFocus(() => addressInputRef.current);
  }, [placeOrderMutation.submitting, placedOrder, previewMutation.submitting, scheduleFocus]);

  const requestPreview = useCallback(async (): Promise<boolean> => {
    if (previewMutation.submitting || placeOrderMutation.submitting || placedOrder !== null) {
      return false;
    }

    const clientError = validateCheckoutAddress(address);
    if (clientError) {
      setAddressError(clientError);
      setFormErrors([]);
      addressInputRef.current?.focus();
      return false;
    }

    const trimmedAddress = address.trim();
    setAddressError(undefined);
    setFormErrors([]);
    setOrderIssues(null);

    try {
      const result = await previewMutation.run(trimmedAddress);
      if (result.items.length === 0) {
        setPreview(null);
        setPreviewAddress(null);
        setCartBecameEmpty(true);
        onCartUpdatedRef.current?.();
        return false;
      }
      setPreview(result);
      setPreviewAddress(trimmedAddress);
      return true;
    } catch (err: unknown) {
      setPreview(null);
      setPreviewAddress(null);

      if (isApiError(err) && err.status === 400 && hasErrorTitle(err, 'cart is empty')) {
        setCartBecameEmpty(true);
        onCartUpdatedRef.current?.();
        return false;
      }

      if (isApiError(err) && Object.keys(err.fieldErrors).length > 0) {
        const mapped = mapFieldErrors(err.fieldErrors, CHECKOUT_FIELD_ORDER);
        if (mapped.fields['address']) {
          setAddressError(mapped.fields['address']);
          addressInputRef.current?.focus();
        }
        if (mapped.summary.length > 0) {
          setFormErrors(mapped.summary);
        } else if (!mapped.fields['address']) {
          setFormErrors([toUserMessage(err)]);
        }
        return false;
      }

      setFormErrors([toUserMessage(err)]);
      return false;
    }
  }, [address, placeOrderMutation.submitting, placedOrder, previewMutation]);

  const placeOrder = useCallback(async (): Promise<boolean> => {
    if (
      placeOrderMutation.submitting ||
      previewMutation.submitting ||
      placedOrder !== null ||
      preview === null ||
      previewAddress === null ||
      address.trim() !== previewAddress
    ) {
      return false;
    }

    setFormErrors([]);
    setOrderIssues(null);

    try {
      const created = await placeOrderMutation.run(previewAddress);
      setPlacedOrder(created);
      onCartUpdatedRef.current?.();
      void initiatePayment(created.orderId);
      return true;
    } catch (err: unknown) {
      if (isApiError(err) && err.status === 400 && hasErrorTitle(err, 'cart is empty')) {
        setCartBecameEmpty(true);
        setPreview(null);
        setPreviewAddress(null);
        onCartUpdatedRef.current?.();
        return false;
      }

      if (isApiError(err) && err.status === 409 && hasErrorTitle(err, 'invalid cart')) {
        // ValidateCartUseCase may remove unavailable items on the server before throwing 409.
        onCartUpdatedRef.current?.();
        const parsedIssues = parseOrderValidationIssues(err.extensions, preview.items);
        if (parsedIssues) {
          setOrderIssues(parsedIssues);
          setFormErrors([]);
        } else {
          setOrderIssues(null);
          setFormErrors([toUserMessage(err)]);
        }
        scheduleFocus(() => feedbackRef.current, true);
        return false;
      }

      if (isApiError(err) && Object.keys(err.fieldErrors).length > 0) {
        const mapped = mapFieldErrors(err.fieldErrors, CHECKOUT_FIELD_ORDER);
        if (mapped.fields['address']) {
          setAddressError(mapped.fields['address']);
          setPreview(null);
          setPreviewAddress(null);
          scheduleFocus(() => addressInputRef.current);
        }
        if (mapped.summary.length > 0) {
          setFormErrors(mapped.summary);
          if (!mapped.fields['address']) {
            scheduleFocus(() => feedbackRef.current, true);
          }
        } else if (!mapped.fields['address']) {
          setFormErrors([toUserMessage(err)]);
          scheduleFocus(() => feedbackRef.current, true);
        }
        return false;
      }

      setFormErrors([toUserMessage(err)]);
      scheduleFocus(() => feedbackRef.current, true);
      return false;
    }
  }, [
    address,
    initiatePayment,
    placeOrderMutation,
    placedOrder,
    preview,
    previewAddress,
    previewMutation.submitting,
    scheduleFocus,
  ]);

  const isCartEmpty =
    placedOrder === null &&
    (cartBecameEmpty ||
      (cartResource.status === 'success' && cartResource.data?.cartItems.length === 0));

  const canPlaceOrder =
    placedOrder === null &&
    preview !== null &&
    previewAddress !== null &&
    address.trim() === previewAddress;

  return {
    access,
    cartStatus: cartResource.status,
    cartErrorMessage: cartResource.status === 'error' ? toUserMessage(cartResource.error) : null,
    reloadCart: cartResource.reload,
    isCartEmpty,
    address,
    addressError,
    addressInputRef,
    feedbackRef,
    formErrors,
    orderIssues,
    preview,
    canPlaceOrder,
    placedOrder,
    paymentPhase,
    paymentClientSecret,
    paymentErrorMessage,
    stripePromise,
    isDarkTheme: isDarkMode.value,
    previewing: previewMutation.submitting,
    placingOrder: placeOrderMutation.submitting,
    onAddressChange: handleAddressChange,
    onAddressBlur: handleAddressBlur,
    editAddress,
    requestPreview,
    placeOrder,
    retryPaymentSetup,
    markPaymentSubmitted,
  };
}
