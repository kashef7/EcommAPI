import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ensureHttpAuthConfigured, resetAuthCoordinationForTests } from '@/core/auth/refresh';
import { clearAuthSession, setAuthenticatedSession } from '@/core/auth/session';
import { isApiError } from '@/core/http/api-error';
import {
  advanceAdminOrder,
  cancelAdminOrder,
  createOrder,
  getAdminOrderById,
  getAdminOrders,
  getDashboardStats,
  getMyOrders,
  getOrderById,
  initiateOrderPayment,
  previewOrder,
} from './orders.api';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('orders.api', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
    clearAuthSession();
    resetAuthCoordinationForTests();
    ensureHttpAuthConfigured();
    setAuthenticatedSession({
      accessToken: 'order-token',
      accessExpiresIn: 900,
      name: 'Ada',
      email: 'ada@example.com',
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('posts preview order request to /orders/preview', async () => {
    const previewBody = {
      address: '123 Example Street',
      items: [
        {
          productName: 'T-Shirt',
          variantLabel: 'Size: Large',
          imageUrl: 'https://example.com/tshirt.jpg',
          unitPrice: 350,
          quantity: 2,
          lineTotal: 700,
        },
      ],
      totalPrice: 700,
    };

    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(jsonResponse(previewBody));
    vi.stubGlobal('fetch', fetchMock);

    const result = await previewOrder({ address: '123 Example Street' });
    expect(result).toEqual(previewBody);
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe('/api/orders/preview');
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('POST');
    expect(fetchMock.mock.calls[0]?.[1]?.body).toBe(
      JSON.stringify({ address: '123 Example Street' }),
    );
  });

  it('posts create order request to /orders and preserves structured ProblemDetails issues on 409', async () => {
    const issues = [
      {
        variantId: 'var-1',
        productName: 'T-Shirt',
        variantLabel: 'Size: Large',
        issueTypes: ['InsufficientStock'],
        messages: ['Only 2 available, but 5 requested.'],
        oldPrice: null,
        newPrice: null,
        availableQuantity: 2,
      },
    ];

    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        jsonResponse(
          {
            orderId: 'order-123',
            address: '123 Example Street',
          },
          200,
        ),
      )
      .mockResolvedValueOnce(
        jsonResponse(
          {
            status: 409,
            title: 'Invalid Cart',
            detail: 'Your cart has changed. Review the issues and try again.',
            issues,
          },
          409,
        ),
      );
    vi.stubGlobal('fetch', fetchMock);

    const created = await createOrder({ address: '123 Example Street' });
    expect(created).toEqual({ orderId: 'order-123', address: '123 Example Street' });
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe('/api/orders');

    try {
      await createOrder({ address: '123 Example Street' });
      throw new Error('Expected createOrder to reject');
    } catch (err: unknown) {
      expect(isApiError(err)).toBe(true);
      if (isApiError(err)) {
        expect(err.status).toBe(409);
        expect(err.title).toBe('Invalid Cart');
        expect(err.extensions).toEqual({ issues });
      }
    }
  });

  it('posts payment initiation to /orders/{orderId}/pay and returns clientSecret', async () => {
    const paymentResponse = {
      paymentId: 'pay-1',
      orderId: 'order-123',
      provider: 'Stripe',
      providerRef: 'pi_123',
      clientSecret: 'pi_123_secret_456',
    };

    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(jsonResponse(paymentResponse));
    vi.stubGlobal('fetch', fetchMock);

    const result = await initiateOrderPayment('order-123');
    expect(result).toEqual(paymentResponse);
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe('/api/orders/order-123/pay');
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('POST');
  });

  it('fetches customer orders and customer order detail', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        jsonResponse({ items: [], totalCount: 0, pageNumber: 1, pageSize: 10, totalPages: 0 }),
      )
      .mockResolvedValueOnce(jsonResponse({ id: 'order-123', status: 'Confirmed' }));
    vi.stubGlobal('fetch', fetchMock);

    await getMyOrders(2, 10);
    await getOrderById('order-123');

    expect(String(fetchMock.mock.calls[0]?.[0])).toBe('/api/orders?page=2&pageSize=10');
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('GET');
    expect(String(fetchMock.mock.calls[1]?.[0])).toBe('/api/orders/order-123');
  });

  it('fetches admin orders, admin detail, advances, cancels, and loads dashboard stats', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        jsonResponse({ items: [], totalCount: 0, pageNumber: 1, pageSize: 20, totalPages: 0 }),
      )
      .mockResolvedValueOnce(
        jsonResponse({ order: { id: 'order-123' }, customerEmail: 'a@b.com', customerName: 'Ada' }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(
        jsonResponse({ totalOrders: 0, byStatus: [], byCategory: [], byTag: [] }),
      )
      .mockResolvedValueOnce(
        jsonResponse({ totalOrders: 0, byStatus: [], byCategory: [], byTag: [] }),
      );
    vi.stubGlobal('fetch', fetchMock);

    await getAdminOrders({
      page: 1,
      pageSize: 20,
      status: 'Confirmed',
      createdFrom: '2026-12-01T00:00:00.000Z',
      createdTo: '2026-12-06T23:59:59.999Z',
      search: 'ada',
    });
    await getAdminOrderById('order-123');
    await advanceAdminOrder('order-123');
    await cancelAdminOrder('order-123', { reason: 'Customer cancelled' });
    await getDashboardStats({
      createdFrom: '2026-12-01T00:00:00.000Z',
      createdTo: '2026-12-06T23:59:59.999Z',
    });
    await getDashboardStats();

    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      '/api/admin/orders?page=1&pageSize=20&status=Confirmed&createdFrom=2026-12-01T00%3A00%3A00.000Z&createdTo=2026-12-06T23%3A59%3A59.999Z&search=ada',
    );
    expect(String(fetchMock.mock.calls[1]?.[0])).toBe('/api/admin/orders/order-123');
    expect(String(fetchMock.mock.calls[2]?.[0])).toBe('/api/admin/orders/order-123/advance');
    expect(fetchMock.mock.calls[2]?.[1]?.method).toBe('PATCH');
    expect(String(fetchMock.mock.calls[3]?.[0])).toBe('/api/admin/orders/order-123/cancel');
    expect(fetchMock.mock.calls[3]?.[1]?.method).toBe('PATCH');
    expect(fetchMock.mock.calls[3]?.[1]?.body).toBe(
      JSON.stringify({ reason: 'Customer cancelled' }),
    );
    expect(String(fetchMock.mock.calls[4]?.[0])).toBe(
      '/api/admin/dashboard?createdFrom=2026-12-01T00%3A00%3A00.000Z&createdTo=2026-12-06T23%3A59%3A59.999Z',
    );
    expect(String(fetchMock.mock.calls[5]?.[0])).toBe('/api/admin/dashboard');
  });
});
