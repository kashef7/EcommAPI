import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { advanceAdminOrder, cancelAdminOrder, getAdminOrders } from '@/api/orders.api';
import type { AdminOrderSummary } from '@/api/types';
import { env } from '@/config/env';
import { invalidateResourceCache, useMutation, useResource } from '@/core/data/useResource';
import { getNextOrderStatus, type OrderStatusValue } from '@/core/format/order-status';
import { isApiError } from '@/core/http/api-error';
import { toUserMessage } from '@/core/http/error-messages';
import { mapFieldErrors } from '@/core/http/problem-details';
import { routes } from '@/core/navigation/routes';
import {
  type AdminOrdersQueryState,
  buildAdminOrdersCacheKey,
  countAdminOrdersActiveFilters,
  DEFAULT_ADMIN_ORDERS_QUERY,
  parseAdminOrdersQuery,
  serializeAdminOrdersQuery,
  toAdminOrdersApiParams,
  validateAdminOrdersDateRange,
} from '../model/admin-orders-query';

const SEARCH_DEBOUNCE_MS = 350;

function readInitialQuery(): AdminOrdersQueryState {
  if (typeof window === 'undefined') {
    return DEFAULT_ADMIN_ORDERS_QUERY;
  }
  return parseAdminOrdersQuery(window.location.search);
}

function buildAdminOrdersUrl(query: AdminOrdersQueryState): string {
  const qs = serializeAdminOrdersQuery(query).toString();
  return qs ? `${routes.adminOrders()}?${qs}` : routes.adminOrders();
}

export function useAdminOrdersPage() {
  const [query, setQuery] = useState<AdminOrdersQueryState>(readInitialQuery);
  const [searchDraft, setSearchDraft] = useState<string>(query.search);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<AdminOrderSummary | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const searchTimerRef = useRef<number | null>(null);
  const initialNormalizedRef = useRef(false);

  const dateRangeError = validateAdminOrdersDateRange(query.createdFrom, query.createdTo);

  const commitQuery = useCallback(
    (next: AdminOrdersQueryState, historyMode: 'push' | 'replace' = 'push') => {
      setQuery(next);
      if (typeof window !== 'undefined') {
        const nextUrl = buildAdminOrdersUrl(next);
        const currentUrl = `${window.location.pathname}${window.location.search}`;
        if (nextUrl !== currentUrl) {
          if (historyMode === 'replace') {
            window.history.replaceState(null, '', nextUrl);
          } else {
            window.history.pushState(null, '', nextUrl);
          }
        }
      }
    },
    [],
  );

  useEffect(() => {
    if (initialNormalizedRef.current || typeof window === 'undefined') {
      return;
    }
    initialNormalizedRef.current = true;
    const normalized = parseAdminOrdersQuery(window.location.search);
    const nextUrl = buildAdminOrdersUrl(normalized);
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    function handlePopState() {
      const parsed = parseAdminOrdersQuery(window.location.search);
      setQuery(parsed);
      setSearchDraft(parsed.search);
      if (searchTimerRef.current !== null) {
        window.clearTimeout(searchTimerRef.current);
        searchTimerRef.current = null;
      }
    }
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (searchTimerRef.current !== null) {
        window.clearTimeout(searchTimerRef.current);
      }
    };
  }, []);

  const cacheKey = dateRangeError === null ? buildAdminOrdersCacheKey(query, env.pageSize) : null;
  const ordersResource = useResource(
    cacheKey,
    (signal) => getAdminOrders(toAdminOrdersApiParams(query, env.pageSize), signal),
    { enabled: dateRangeError === null },
  );

  useEffect(() => {
    const data = ordersResource.data;
    if (!data) {
      return;
    }
    const maxPage = Math.max(1, data.totalPages);
    if (query.page > maxPage) {
      commitQuery({ ...query, page: maxPage }, 'replace');
    }
  }, [ordersResource.data, query, commitQuery]);

  const setStatusFilter = useCallback(
    (status: OrderStatusValue | '') => {
      commitQuery({ ...query, status, page: 1 });
    },
    [query, commitQuery],
  );

  const setCreatedFrom = useCallback(
    (createdFrom: string) => {
      commitQuery({ ...query, createdFrom, page: 1 });
    },
    [query, commitQuery],
  );

  const setCreatedTo = useCallback(
    (createdTo: string) => {
      commitQuery({ ...query, createdTo, page: 1 });
    },
    [query, commitQuery],
  );

  const setSearchInput = useCallback((value: string) => {
    setSearchDraft(value);
    if (searchTimerRef.current !== null) {
      window.clearTimeout(searchTimerRef.current);
    }
    searchTimerRef.current = window.setTimeout(() => {
      searchTimerRef.current = null;
      setQuery((current) => {
        const next = { ...current, search: value.trim(), page: 1 };
        if (typeof window !== 'undefined') {
          const nextUrl = buildAdminOrdersUrl(next);
          const currentUrl = `${window.location.pathname}${window.location.search}`;
          if (nextUrl !== currentUrl) {
            window.history.pushState(null, '', nextUrl);
          }
        }
        return next;
      });
    }, SEARCH_DEBOUNCE_MS);
  }, []);

  const clearFilters = useCallback(() => {
    if (searchTimerRef.current !== null) {
      window.clearTimeout(searchTimerRef.current);
      searchTimerRef.current = null;
    }
    setSearchDraft('');
    commitQuery(DEFAULT_ADMIN_ORDERS_QUERY);
  }, [commitQuery]);

  const setPage = useCallback(
    (page: number) => {
      commitQuery({ ...query, page });
    },
    [query, commitQuery],
  );

  const advanceMutation = useMutation<string, unknown>((orderId) => advanceAdminOrder(orderId));
  const cancelMutation = useMutation<
    { readonly orderId: string; readonly reason: string },
    unknown
  >(({ orderId, reason }) => cancelAdminOrder(orderId, { reason }));

  const handleAdvanceOrder = useCallback(
    async (order: AdminOrderSummary): Promise<'InProgress' | 'Delivered' | null> => {
      const nextStage = getNextOrderStatus(order.status);
      if (!nextStage || busyOrderId !== null) {
        return null;
      }
      setBusyOrderId(order.id);
      setActionError(null);
      try {
        await advanceMutation.run(order.id);
        invalidateResourceCache('admin-orders');
        invalidateResourceCache(`admin-order-detail:${order.id}`);
        invalidateResourceCache('admin-dashboard');
        ordersResource.reload();
        return nextStage;
      } catch (err: unknown) {
        const message = toUserMessage(err);
        setActionError(message);
        if (isApiError(err) && (err.status === 404 || err.status === 409)) {
          ordersResource.reload();
        }
        return null;
      } finally {
        setBusyOrderId(null);
      }
    },
    [advanceMutation, busyOrderId, ordersResource],
  );

  const openCancelDialog = useCallback((order: AdminOrderSummary) => {
    setCancelTarget(order);
    setCancelError(null);
  }, []);

  const closeCancelDialog = useCallback(() => {
    if (cancelMutation.status === 'loading') {
      return;
    }
    setCancelTarget(null);
    setCancelError(null);
  }, [cancelMutation.status]);

  const handleConfirmCancel = useCallback(
    async (reason: string): Promise<boolean> => {
      if (!cancelTarget || busyOrderId !== null) {
        return false;
      }
      setBusyOrderId(cancelTarget.id);
      setCancelError(null);
      setActionError(null);
      try {
        await cancelMutation.run({ orderId: cancelTarget.id, reason: reason.trim() });
        const cancelledId = cancelTarget.id;
        setCancelTarget(null);
        invalidateResourceCache('admin-orders');
        invalidateResourceCache(`admin-order-detail:${cancelledId}`);
        invalidateResourceCache('admin-dashboard');
        ordersResource.reload();
        return true;
      } catch (err: unknown) {
        let message = toUserMessage(err);
        if (isApiError(err) && Object.keys(err.fieldErrors).length > 0) {
          const mapped = mapFieldErrors(err.fieldErrors, ['reason']);
          message = mapped.fields['reason'] ?? mapped.summary[0] ?? message;
        }
        setCancelError(message);
        if (isApiError(err) && (err.status === 404 || err.status === 409)) {
          ordersResource.reload();
        }
        return false;
      } finally {
        setBusyOrderId(null);
      }
    },
    [busyOrderId, cancelMutation, cancelTarget, ordersResource],
  );

  return {
    query,
    searchDraft,
    dateRangeError,
    activeFilterCount: countAdminOrdersActiveFilters(query),
    ordersResource,
    loadErrorMessage:
      ordersResource.status === 'error' ? toUserMessage(ordersResource.error) : null,
    actionError,
    dismissActionError: () => setActionError(null),
    busyOrderId,
    cancelTarget,
    cancelError,
    cancelling: cancelMutation.status === 'loading',
    setStatusFilter,
    setCreatedFrom,
    setCreatedTo,
    setSearchInput,
    clearFilters,
    setPage,
    handleAdvanceOrder,
    openCancelDialog,
    closeCancelDialog,
    handleConfirmCancel,
  };
}
