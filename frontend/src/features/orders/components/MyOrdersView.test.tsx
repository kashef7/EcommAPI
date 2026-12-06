import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ensureHttpAuthConfigured, resetAuthCoordinationForTests } from '@/core/auth/refresh';
import { sessionState } from '@/core/auth/session';
import { clearResourceCache } from '@/core/data/useResource';
import { MyOrdersView } from './MyOrdersView';

const originalLocation = window.location;

function mockLocation(pathname = '/orders.html', search = '') {
  const replace = vi.fn();
  const assign = vi.fn();
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: {
      ...originalLocation,
      pathname,
      search,
      href: `http://localhost:5173${pathname}${search}`,
      origin: 'http://localhost:5173',
      replace,
      assign,
    },
  });
  return { replace, assign };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

beforeEach(() => {
  clearResourceCache();
  resetAuthCoordinationForTests();
  ensureHttpAuthConfigured();
  sessionState.value = {
    status: 'authenticated',
    accessToken: 'tok',
    expiresAt: Date.now() + 60_000,
    isAdmin: false,
    name: 'Clara',
    email: 'clara@example.com',
  };
  mockLocation('/orders.html', '');
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: originalLocation,
  });
});

describe('MyOrdersView', () => {
  it('redirects anonymous visitors to login with next=/orders.html', () => {
    const { replace } = mockLocation('/orders.html', '');
    sessionState.value = { status: 'anonymous' };

    render(<MyOrdersView />);
    expect(replace).toHaveBeenCalledWith('/login.html?next=%2Forders.html');
  });

  it('renders loading skeleton and recovers via ErrorState retry', async () => {
    let resolveOrders: ((res: Response) => void) | null = null;
    const pendingPromise = new Promise<Response>((resolve) => {
      resolveOrders = resolve;
    });

    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementationOnce(() => pendingPromise)
      .mockResolvedValueOnce(
        jsonResponse({
          items: [
            {
              id: '11111111-1111-4111-8111-111111111111',
              status: 'Confirmed',
              total: 120,
              createdAt: '2026-12-01T10:00:00Z',
              itemCount: 2,
              paymentStatus: 'Paid',
            },
          ],
          totalCount: 1,
          pageNumber: 1,
          pageSize: 20,
          totalPages: 1,
        }),
      );
    vi.stubGlobal('fetch', fetchMock);

    render(<MyOrdersView />);
    expect(screen.getByLabelText('Loading your orders').getAttribute('aria-busy')).toBe('true');

    resolveOrders!(jsonResponse({ status: 500, title: 'Server Error' }, 500));

    await waitFor(() => {
      expect(screen.getByText('Could not load orders')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    await waitFor(() => {
      expect(screen.getByText('11111111-1111-4111-8111-111111111111')).toBeTruthy();
    });
    expect(screen.getByText('Confirmed')).toBeTruthy();
    expect(screen.getByText('Paid')).toBeTruthy();
    expect(screen.getByText('$120.00')).toBeTruthy();
    expect(screen.getByText('2 items')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'View order' }).getAttribute('href')).toBe(
      '/order.html?id=11111111-1111-4111-8111-111111111111',
    );
  });

  it('shows empty state when the customer has no orders', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockResolvedValueOnce(
        jsonResponse({
          items: [],
          totalCount: 0,
          pageNumber: 1,
          pageSize: 20,
          totalPages: 0,
        }),
      ),
    );

    render(<MyOrdersView />);

    await waitFor(() => {
      expect(screen.getByText('No orders yet')).toBeTruthy();
    });
    expect(screen.getByRole('link', { name: 'Browse catalog' }).getAttribute('href')).toBe(
      '/index.html',
    );
  });

  it('supports pagination and sends page query param', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        jsonResponse({
          items: [
            {
              id: '11111111-1111-4111-8111-111111111111',
              status: 'Delivered',
              total: 45,
              createdAt: '2026-12-01T10:00:00Z',
              itemCount: 1,
              paymentStatus: 'Paid',
            },
          ],
          totalCount: 25,
          pageNumber: 1,
          pageSize: 20,
          totalPages: 2,
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          items: [
            {
              id: '22222222-2222-4222-8222-222222222222',
              status: 'PendingPayment',
              total: 80,
              createdAt: '2026-11-30T10:00:00Z',
              itemCount: 1,
              paymentStatus: null,
            },
          ],
          totalCount: 25,
          pageNumber: 2,
          pageSize: 20,
          totalPages: 2,
        }),
      );
    vi.stubGlobal('fetch', fetchMock);

    render(<MyOrdersView />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Page 2' })).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Page 2' }));

    await waitFor(() => {
      expect(screen.getByText('22222222-2222-4222-8222-222222222222')).toBeTruthy();
    });
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain('/api/orders?page=2&pageSize=20');
    expect(screen.getByText('Not started')).toBeTruthy();
  });
});
