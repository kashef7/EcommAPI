import { isValidIsoDateInput, toUtcEndOfDayIso, toUtcStartOfDayIso } from '@/core/format/date';
import { ALL_ORDER_STATUSES, type OrderStatusValue } from '@/core/format/order-status';
import { isValidGuid, LIMITS, validateRequiredText } from '@/core/validation/validators';

export interface AdminOrdersQueryState {
  readonly page: number;
  readonly status: OrderStatusValue | '';
  readonly createdFrom: string;
  readonly createdTo: string;
  readonly search: string;
}

export const DEFAULT_ADMIN_ORDERS_QUERY: AdminOrdersQueryState = {
  page: 1,
  status: '',
  createdFrom: '',
  createdTo: '',
  search: '',
};

const VALID_STATUS_SET = new Set<string>(ALL_ORDER_STATUSES);

function parsePage(raw: string | null): number {
  if (!raw) {
    return 1;
  }
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    return 1;
  }
  const parsed = Number.parseInt(trimmed, 10);
  return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : 1;
}

function parseStatus(raw: string | null): OrderStatusValue | '' {
  if (!raw) {
    return '';
  }
  const trimmed = raw.trim();
  return VALID_STATUS_SET.has(trimmed) ? (trimmed as OrderStatusValue) : '';
}

function parseDateParam(raw: string | null): string {
  if (!raw) {
    return '';
  }
  const trimmed = raw.trim();
  return isValidIsoDateInput(trimmed) ? trimmed : '';
}

export function parseAdminOrdersQuery(search: string): AdminOrdersQueryState {
  const params = new URLSearchParams(search);
  return {
    page: parsePage(params.get('page')),
    status: parseStatus(params.get('status')),
    createdFrom: parseDateParam(params.get('createdFrom')),
    createdTo: parseDateParam(params.get('createdTo')),
    search: (params.get('search') ?? '').trim(),
  };
}

export function serializeAdminOrdersQuery(query: AdminOrdersQueryState): URLSearchParams {
  const params = new URLSearchParams();
  if (query.page > 1) {
    params.set('page', String(query.page));
  }
  if (query.status) {
    params.set('status', query.status);
  }
  if (query.createdFrom) {
    params.set('createdFrom', query.createdFrom);
  }
  if (query.createdTo) {
    params.set('createdTo', query.createdTo);
  }
  const trimmedSearch = query.search.trim();
  if (trimmedSearch.length > 0) {
    params.set('search', trimmedSearch);
  }
  return params;
}

export function countAdminOrdersActiveFilters(query: AdminOrdersQueryState): number {
  let count = 0;
  if (query.status) count += 1;
  if (query.createdFrom) count += 1;
  if (query.createdTo) count += 1;
  if (query.search.trim().length > 0) count += 1;
  return count;
}

export function validateAdminOrdersDateRange(
  createdFrom: string,
  createdTo: string,
): string | null {
  if (createdFrom && !isValidIsoDateInput(createdFrom)) {
    return 'From date must be a valid YYYY-MM-DD date.';
  }
  if (createdTo && !isValidIsoDateInput(createdTo)) {
    return 'To date must be a valid YYYY-MM-DD date.';
  }
  if (createdFrom && createdTo && createdFrom > createdTo) {
    return 'Start date cannot be after end date.';
  }
  return null;
}

export interface AdminOrdersApiFilterPayload {
  readonly page: number;
  readonly pageSize: number;
  readonly status?: OrderStatusValue;
  readonly createdFrom?: string;
  readonly createdTo?: string;
  readonly search?: string;
}

export function toAdminOrdersApiParams(
  query: AdminOrdersQueryState,
  pageSize: number,
): AdminOrdersApiFilterPayload {
  const trimmedSearch = query.search.trim();
  return {
    page: query.page,
    pageSize,
    ...(query.status ? { status: query.status } : {}),
    ...(query.createdFrom ? { createdFrom: toUtcStartOfDayIso(query.createdFrom) } : {}),
    ...(query.createdTo ? { createdTo: toUtcEndOfDayIso(query.createdTo) } : {}),
    ...(trimmedSearch ? { search: trimmedSearch } : {}),
  };
}

export function buildAdminOrdersCacheKey(query: AdminOrdersQueryState, pageSize: number): string {
  const qs = serializeAdminOrdersQuery(query).toString();
  return `admin-orders:ps=${pageSize}:${qs}`;
}

export function parseAdminOrderId(search: string): {
  readonly orderId: string | null;
  readonly isValidId: boolean;
} {
  const raw = new URLSearchParams(search).get('id')?.trim() ?? null;
  return {
    orderId: raw,
    isValidId: isValidGuid(raw),
  };
}

export function validateCancelOrderReason(reason: string): string | undefined {
  return validateRequiredText(reason, 'Cancellation reason', LIMITS.cancelReasonMax);
}
