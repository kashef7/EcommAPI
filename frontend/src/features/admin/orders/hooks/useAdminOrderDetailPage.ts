import { useCallback, useMemo, useState } from 'preact/hooks';
import { advanceAdminOrder, cancelAdminOrder, getAdminOrderById } from '@/api/orders.api';
import { invalidateResourceCache, useMutation, useResource } from '@/core/data/useResource';
import { getNextOrderStatus } from '@/core/format/order-status';
import { isApiError } from '@/core/http/api-error';
import { toUserMessage } from '@/core/http/error-messages';
import { mapFieldErrors } from '@/core/http/problem-details';
import { parseAdminOrderId } from '../model/admin-orders-query';

export function useAdminOrderDetailPage() {
  const parsed = useMemo(
    () =>
      typeof window === 'undefined'
        ? { orderId: null, isValidId: false }
        : parseAdminOrderId(window.location.search),
    [],
  );

  const canFetch = parsed.orderId !== null && parsed.isValidId;
  const orderResource = useResource(
    canFetch ? `admin-order-detail:${parsed.orderId}` : null,
    (signal) => getAdminOrderById(parsed.orderId ?? '', signal),
    { enabled: canFetch },
  );

  const [actionError, setActionError] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const advanceMutation = useMutation<string, unknown>((id) => advanceAdminOrder(id));
  const cancelMutation = useMutation<{ readonly id: string; readonly reason: string }, unknown>(
    ({ id, reason }) => cancelAdminOrder(id, { reason }),
  );

  const handleAdvance = useCallback(async (): Promise<'InProgress' | 'Delivered' | null> => {
    const detail = orderResource.data;
    if (!detail || advanceMutation.status === 'loading') {
      return null;
    }
    const nextStage = getNextOrderStatus(detail.order.status);
    if (!nextStage) {
      return null;
    }
    setActionError(null);
    try {
      await advanceMutation.run(detail.order.id);
      invalidateResourceCache('admin-orders');
      invalidateResourceCache(`admin-order-detail:${detail.order.id}`);
      invalidateResourceCache('admin-dashboard');
      orderResource.reload();
      return nextStage;
    } catch (err: unknown) {
      const message = toUserMessage(err);
      setActionError(message);
      if (isApiError(err) && (err.status === 404 || err.status === 409)) {
        orderResource.reload();
      }
      return null;
    }
  }, [advanceMutation, orderResource]);

  const openCancelDialog = useCallback(() => {
    setCancelOpen(true);
    setCancelError(null);
  }, []);

  const closeCancelDialog = useCallback(() => {
    if (cancelMutation.status === 'loading') {
      return;
    }
    setCancelOpen(false);
    setCancelError(null);
  }, [cancelMutation.status]);

  const handleConfirmCancel = useCallback(
    async (reason: string): Promise<boolean> => {
      const detail = orderResource.data;
      if (!detail || cancelMutation.status === 'loading') {
        return false;
      }
      setCancelError(null);
      setActionError(null);
      try {
        await cancelMutation.run({ id: detail.order.id, reason: reason.trim() });
        setCancelOpen(false);
        invalidateResourceCache('admin-orders');
        invalidateResourceCache(`admin-order-detail:${detail.order.id}`);
        invalidateResourceCache('admin-dashboard');
        orderResource.reload();
        return true;
      } catch (err: unknown) {
        let message = toUserMessage(err);
        if (isApiError(err) && Object.keys(err.fieldErrors).length > 0) {
          const mapped = mapFieldErrors(err.fieldErrors, ['reason']);
          message = mapped.fields['reason'] ?? mapped.summary[0] ?? message;
        }
        setCancelError(message);
        if (isApiError(err) && (err.status === 404 || err.status === 409)) {
          orderResource.reload();
        }
        return false;
      }
    },
    [cancelMutation, orderResource],
  );

  const isNotFound =
    !parsed.isValidId ||
    (orderResource.status === 'error' &&
      isApiError(orderResource.error) &&
      orderResource.error.status === 404);

  return {
    orderId: parsed.orderId,
    isValidId: parsed.isValidId,
    detail: orderResource.data,
    status: orderResource.status,
    isNotFound,
    loadErrorMessage: orderResource.status === 'error' ? toUserMessage(orderResource.error) : null,
    reload: orderResource.reload,
    actionError,
    dismissActionError: () => setActionError(null),
    advancing: advanceMutation.status === 'loading',
    cancelOpen,
    cancelError,
    cancelling: cancelMutation.status === 'loading',
    handleAdvance,
    openCancelDialog,
    closeCancelDialog,
    handleConfirmCancel,
  };
}
