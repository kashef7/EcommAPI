import { useCallback, useEffect, useState } from 'preact/hooks';
import { getMyOrders } from '@/api/orders.api';
import { usePageAccess } from '@/core/auth/usePageAccess';
import { useResource } from '@/core/data/useResource';
import { toUserMessage } from '@/core/http/error-messages';
import { routes } from '@/core/navigation/routes';
import { parsePositivePageParam } from '../model/order-polling';

const MY_ORDERS_PAGE_SIZE = 20;

function readPageFromUrl(): number {
  if (typeof window === 'undefined') {
    return 1;
  }
  return parsePositivePageParam(window.location.search);
}

export function useMyOrdersPage() {
  const access = usePageAccess('authenticated');
  const [page, setPageState] = useState<number>(readPageFromUrl);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    function handlePopState() {
      setPageState(readPageFromUrl());
    }
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const ordersResource = useResource(
    access === 'allowed' ? `my-orders:${page}` : null,
    (signal) => getMyOrders(page, MY_ORDERS_PAGE_SIZE, signal),
    { enabled: access === 'allowed' },
  );

  const commitPage = useCallback((nextPage: number, mode: 'push' | 'replace' = 'push') => {
    const safePage = Math.max(1, nextPage);
    setPageState(safePage);
    if (typeof window !== 'undefined') {
      const nextUrl = routes.orders(safePage);
      const currentUrl = `${window.location.pathname}${window.location.search}`;
      if (nextUrl !== currentUrl) {
        if (mode === 'replace') {
          window.history.replaceState(null, '', nextUrl);
        } else {
          window.history.pushState(null, '', nextUrl);
        }
      }
    }
  }, []);

  useEffect(() => {
    const data = ordersResource.data;
    if (!data) {
      return;
    }
    const maxPage = Math.max(1, data.totalPages);
    if (page > maxPage) {
      commitPage(maxPage, 'replace');
    }
  }, [ordersResource.data, page, commitPage]);

  return {
    access,
    page,
    ordersResource,
    errorMessage: ordersResource.status === 'error' ? toUserMessage(ordersResource.error) : null,
    setPage: (next: number) => commitPage(next, 'push'),
  };
}
