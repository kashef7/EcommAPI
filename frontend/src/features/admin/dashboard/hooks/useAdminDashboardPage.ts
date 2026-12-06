import { useCallback, useEffect, useState } from 'preact/hooks';
import { getDashboardStats } from '@/api/orders.api';
import { useResource } from '@/core/data/useResource';
import { toUserMessage } from '@/core/http/error-messages';
import { routes } from '@/core/navigation/routes';
import {
  buildDashboardCacheKey,
  type DashboardPreset,
  type DashboardRangeState,
  getPresetRange,
  parseDashboardRange,
  serializeDashboardRange,
  toDashboardApiParams,
  validateDashboardDateRange,
} from '../model/dashboard-range';

function readInitialRange(): DashboardRangeState {
  if (typeof window === 'undefined') {
    return getPresetRange('last30');
  }
  return parseDashboardRange(window.location.search);
}

function buildDashboardUrl(range: DashboardRangeState): string {
  const qs = serializeDashboardRange(range).toString();
  return qs ? `${routes.adminDashboard()}?${qs}` : routes.adminDashboard();
}

export function useAdminDashboardPage() {
  const [range, setRange] = useState<DashboardRangeState>(readInitialRange);

  const dateRangeError = validateDashboardDateRange(range.createdFrom, range.createdTo);

  const commitRange = useCallback(
    (next: DashboardRangeState, mode: 'push' | 'replace' = 'push') => {
      setRange(next);
      if (typeof window !== 'undefined') {
        const nextUrl = buildDashboardUrl(next);
        const currentUrl = `${window.location.pathname}${window.location.search}`;
        if (nextUrl !== currentUrl) {
          if (mode === 'replace') {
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
    if (typeof window === 'undefined') {
      return;
    }
    function handlePopState() {
      setRange(parseDashboardRange(window.location.search));
    }
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const cacheKey = dateRangeError === null ? buildDashboardCacheKey(range) : null;
  const statsResource = useResource(
    cacheKey,
    (signal) => getDashboardStats(toDashboardApiParams(range), signal),
    { enabled: dateRangeError === null },
  );

  const selectPreset = useCallback(
    (preset: Exclude<DashboardPreset, 'custom'>) => {
      commitRange(getPresetRange(preset));
    },
    [commitRange],
  );

  const setCreatedFrom = useCallback(
    (createdFrom: string) => {
      commitRange({
        preset: 'custom',
        createdFrom,
        createdTo: range.createdTo,
      });
    },
    [commitRange, range.createdTo],
  );

  const setCreatedTo = useCallback(
    (createdTo: string) => {
      commitRange({
        preset: 'custom',
        createdFrom: range.createdFrom,
        createdTo,
      });
    },
    [commitRange, range.createdFrom],
  );

  return {
    range,
    dateRangeError,
    statsResource,
    errorMessage: statsResource.status === 'error' ? toUserMessage(statsResource.error) : null,
    selectPreset,
    setCreatedFrom,
    setCreatedTo,
  };
}
