import type { Stripe } from '@stripe/stripe-js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { getOrderById, initiateOrderPayment } from '@/api/orders.api';
import type { OrderDetail } from '@/api/types';
import { env } from '@/config/env';
import { usePageAccess } from '@/core/auth/usePageAccess';
import { useResource } from '@/core/data/useResource';
import { isApiError } from '@/core/http/api-error';
import { toUserMessage } from '@/core/http/error-messages';
import { routes } from '@/core/navigation/routes';
import { isDarkMode } from '@/core/theme/theme';
import { ORDER_COPY } from '../copy';
import {
  hasPollingExpired,
  ORDER_POLL_INTERVAL_MS,
  parseOrderDetailSearch,
  shouldPollOrderStatus,
} from '../model/order-polling';
import { isOrderNotPayableError, type PaymentStepPhase } from '../model/payment-state';
import { getStripeClientPromise } from './stripe-client';

export function useOrderDetailPage() {
  const access = usePageAccess('authenticated');
  const parsed = useMemo(
    () =>
      typeof window === 'undefined'
        ? { orderId: null, isValidId: false, confirming: false }
        : parseOrderDetailSearch(window.location.search),
    [],
  );

  const canFetch = access === 'allowed' && parsed.orderId !== null && parsed.isValidId;

  const orderResource = useResource(
    canFetch ? `order-detail:${parsed.orderId}` : null,
    (signal) => getOrderById(parsed.orderId ?? '', signal),
    { enabled: canFetch },
  );

  const [polledOrder, setPolledOrder] = useState<OrderDetail | null>(null);
  const [confirming, setConfirming] = useState(parsed.confirming);
  const [pollingTimedOut, setPollingTimedOut] = useState(false);
  const [justConfirmed, setJustConfirmed] = useState(false);
  const [pollTick, setPollTick] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentPhase, setPaymentPhase] = useState<PaymentStepPhase>('initiating');
  const [paymentClientSecret, setPaymentClientSecret] = useState<string | null>(null);
  const [paymentErrorMessage, setPaymentErrorMessage] = useState<string | null>(null);
  const [stripePromise, setStripePromise] = useState<Promise<Stripe | null> | null>(null);

  const pollStartRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const refreshControllerRef = useRef<AbortController | null>(null);
  const paymentSeqRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      refreshControllerRef.current?.abort();
    };
  }, []);

  const order = polledOrder ?? orderResource.data ?? null;
  const activeStatus = order?.status;
  const isPolling = shouldPollOrderStatus(activeStatus, confirming, pollingTimedOut);

  useEffect(() => {
    if (!canFetch || !parsed.orderId || !isPolling) {
      return;
    }

    if (pollStartRef.current === null) {
      pollStartRef.current = Date.now();
    }

    const controller = new AbortController();
    const orderId = parsed.orderId;

    const timerId = window.setTimeout(() => {
      void getOrderById(orderId, controller.signal)
        .then((fresh) => {
          if (!mountedRef.current || controller.signal.aborted) {
            return;
          }
          setPolledOrder(fresh);
          if (fresh.status !== 'PendingPayment') {
            setConfirming(false);
            setPollingTimedOut(false);
            setJustConfirmed(fresh.status === 'Confirmed');
            pollStartRef.current = null;
            return;
          }

          const startedAt = pollStartRef.current ?? Date.now();
          if (hasPollingExpired(startedAt, Date.now())) {
            setConfirming(false);
            setPollingTimedOut(true);
            pollStartRef.current = null;
            return;
          }

          setPollTick((prev) => prev + 1);
        })
        .catch(() => {
          if (!mountedRef.current || controller.signal.aborted) {
            return;
          }
          const startedAt = pollStartRef.current ?? Date.now();
          if (hasPollingExpired(startedAt, Date.now())) {
            setConfirming(false);
            setPollingTimedOut(true);
            pollStartRef.current = null;
            return;
          }
          setPollTick((prev) => prev + 1);
        });
    }, ORDER_POLL_INTERVAL_MS);

    return () => {
      window.clearTimeout(timerId);
      controller.abort();
    };
  }, [canFetch, parsed.orderId, isPolling, pollTick]);

  const refreshStatus = useCallback(async (): Promise<{
    readonly ok: boolean;
    readonly errorMessage?: string;
  }> => {
    if (!parsed.orderId || !parsed.isValidId) {
      return { ok: false };
    }
    refreshControllerRef.current?.abort();
    const controller = new AbortController();
    refreshControllerRef.current = controller;
    setRefreshing(true);

    try {
      const fresh = await getOrderById(parsed.orderId, controller.signal);
      if (!mountedRef.current || controller.signal.aborted) {
        return { ok: false };
      }
      setPolledOrder(fresh);
      if (fresh.status !== 'PendingPayment') {
        setPollingTimedOut(false);
        setConfirming(false);
        setJustConfirmed(fresh.status === 'Confirmed');
      }
      return { ok: true };
    } catch (err: unknown) {
      if (mountedRef.current && !controller.signal.aborted) {
        return { ok: false, errorMessage: toUserMessage(err) };
      }
      return { ok: false };
    } finally {
      if (mountedRef.current && !controller.signal.aborted) {
        setRefreshing(false);
      }
    }
  }, [parsed.isValidId, parsed.orderId]);

  const startContinuePayment = useCallback(async () => {
    if (!parsed.orderId || !parsed.isValidId) {
      return;
    }
    const seq = ++paymentSeqRef.current;
    setPaymentOpen(true);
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
      const initiated = await initiateOrderPayment(parsed.orderId);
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
        void refreshStatus();
      } else {
        setPaymentPhase('error');
        setPaymentErrorMessage(message);
      }
    }
  }, [parsed.isValidId, parsed.orderId, refreshStatus]);

  const closeContinuePayment = useCallback(() => {
    setPaymentOpen(false);
  }, []);

  const handleContinuePaymentSubmitted = useCallback(() => {
    setPaymentOpen(false);
    setPollingTimedOut(false);
    setJustConfirmed(false);
    pollStartRef.current = Date.now();
    setConfirming(true);
    setPollTick((prev) => prev + 1);

    if (typeof window !== 'undefined' && parsed.orderId) {
      window.history.replaceState(null, '', routes.orderDetail(parsed.orderId, true));
    }
  }, [parsed.orderId]);

  const isNotFound =
    !parsed.isValidId ||
    (orderResource.status === 'error' &&
      isApiError(orderResource.error) &&
      orderResource.error.status === 404);

  return {
    access,
    orderId: parsed.orderId,
    isValidId: parsed.isValidId,
    order,
    status: orderResource.status,
    isNotFound,
    errorMessage: orderResource.status === 'error' ? toUserMessage(orderResource.error) : null,
    reload: orderResource.reload,
    isPolling,
    pollingTimedOut,
    justConfirmed,
    refreshing,
    refreshStatus,
    paymentOpen,
    paymentPhase,
    paymentClientSecret,
    paymentErrorMessage,
    stripePromise,
    isDarkTheme: isDarkMode.value,
    startContinuePayment,
    closeContinuePayment,
    handleContinuePaymentSubmitted,
  };
}
