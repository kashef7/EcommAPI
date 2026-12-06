import { apiRequest, apiVoidRequest } from '@/core/http/client';
import type {
  AdminOrderDetail,
  AdminOrderQueryParams,
  AdminOrderSummary,
  CancelOrderRequest,
  CreatedOrderResponse,
  CreateOrderRequest,
  DashboardQueryParams,
  DashboardStats,
  OrderDetail,
  OrderPreview,
  OrderSummary,
  PagedResult,
  PaymentInitiatedResponse,
} from './types';

function appendOptionalParam(search: URLSearchParams, key: string, value: string | undefined) {
  if (value !== undefined && value.length > 0) {
    search.set(key, value);
  }
}

export function previewOrder(
  payload: CreateOrderRequest,
  signal?: AbortSignal,
): Promise<OrderPreview> {
  return apiRequest<OrderPreview>('/orders/preview', {
    method: 'POST',
    body: payload,
    auth: 'required',
    ...(signal ? { signal } : {}),
  });
}

export function createOrder(payload: CreateOrderRequest): Promise<CreatedOrderResponse> {
  return apiRequest<CreatedOrderResponse>('/orders', {
    method: 'POST',
    body: payload,
    auth: 'required',
  });
}

export function initiateOrderPayment(orderId: string): Promise<PaymentInitiatedResponse> {
  return apiRequest<PaymentInitiatedResponse>(`/orders/${encodeURIComponent(orderId)}/pay`, {
    method: 'POST',
    auth: 'required',
  });
}

export function getMyOrders(
  page = 1,
  pageSize = 20,
  signal?: AbortSignal,
): Promise<PagedResult<OrderSummary>> {
  const search = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  return apiRequest<PagedResult<OrderSummary>>(`/orders?${search.toString()}`, {
    method: 'GET',
    auth: 'required',
    ...(signal ? { signal } : {}),
  });
}

export function getOrderById(orderId: string, signal?: AbortSignal): Promise<OrderDetail> {
  return apiRequest<OrderDetail>(`/orders/${encodeURIComponent(orderId)}`, {
    method: 'GET',
    auth: 'required',
    ...(signal ? { signal } : {}),
  });
}

export function getAdminOrders(
  params: AdminOrderQueryParams = {},
  signal?: AbortSignal,
): Promise<PagedResult<AdminOrderSummary>> {
  const search = new URLSearchParams();
  if (params.page !== undefined) search.set('page', String(params.page));
  if (params.pageSize !== undefined) search.set('pageSize', String(params.pageSize));
  appendOptionalParam(search, 'status', params.status);
  appendOptionalParam(search, 'createdFrom', params.createdFrom);
  appendOptionalParam(search, 'createdTo', params.createdTo);
  appendOptionalParam(search, 'search', params.search);

  const qs = search.toString();
  return apiRequest<PagedResult<AdminOrderSummary>>(qs ? `/admin/orders?${qs}` : '/admin/orders', {
    method: 'GET',
    auth: 'required',
    ...(signal ? { signal } : {}),
  });
}

export function getAdminOrderById(
  orderId: string,
  signal?: AbortSignal,
): Promise<AdminOrderDetail> {
  return apiRequest<AdminOrderDetail>(`/admin/orders/${encodeURIComponent(orderId)}`, {
    method: 'GET',
    auth: 'required',
    ...(signal ? { signal } : {}),
  });
}

export function advanceAdminOrder(orderId: string): Promise<void> {
  return apiVoidRequest(`/admin/orders/${encodeURIComponent(orderId)}/advance`, {
    method: 'PATCH',
    auth: 'required',
  });
}

export function cancelAdminOrder(orderId: string, payload: CancelOrderRequest): Promise<void> {
  return apiVoidRequest(`/admin/orders/${encodeURIComponent(orderId)}/cancel`, {
    method: 'PATCH',
    body: payload,
    auth: 'required',
  });
}

export function getDashboardStats(
  params: DashboardQueryParams = {},
  signal?: AbortSignal,
): Promise<DashboardStats> {
  const search = new URLSearchParams();
  appendOptionalParam(search, 'createdFrom', params.createdFrom);
  appendOptionalParam(search, 'createdTo', params.createdTo);

  const qs = search.toString();
  return apiRequest<DashboardStats>(qs ? `/admin/dashboard?${qs}` : '/admin/dashboard', {
    method: 'GET',
    auth: 'required',
    ...(signal ? { signal } : {}),
  });
}
