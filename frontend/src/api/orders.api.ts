import { apiRequest } from '@/core/http/client';
import type { CreatedOrderResponse, CreateOrderRequest, OrderPreview } from './types';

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
