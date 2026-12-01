import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ensureHttpAuthConfigured, resetAuthCoordinationForTests } from '@/core/auth/refresh';
import { clearAuthSession, setAuthenticatedSession } from '@/core/auth/session';
import { isApiError } from '@/core/http/api-error';
import { createOrder, previewOrder } from './orders.api';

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
});
