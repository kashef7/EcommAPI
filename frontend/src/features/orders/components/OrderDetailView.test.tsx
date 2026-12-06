import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact';
import type { ComponentChildren } from 'preact';
import { useEffect } from 'preact/hooks';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ensureHttpAuthConfigured, resetAuthCoordinationForTests } from '@/core/auth/refresh';
import { sessionState } from '@/core/auth/session';
import { clearResourceCache } from '@/core/data/useResource';

const mockConfirmPayment = vi.fn();
const mockStripeInstance = {
  confirmPayment: mockConfirmPayment,
};

vi.mock('@/config/env', () => ({
  env: {
    appName: 'Royal Market',
    apiBaseUrl: '/api',
    requestTimeoutMs: 15000,
    locale: 'en-US',
    currencyCode: 'USD',
    pageSize: 12,
    logLevel: 'warn',
    lowStockThreshold: 5,
    stripePublishableKey: 'pk_test_vitest_placeholder',
    isDev: false,
    isProd: true,
  },
  envValidation: { ok: true },
}));

vi.mock('@stripe/stripe-js', () => ({
  loadStripe: vi.fn(() => Promise.resolve(mockStripeInstance)),
}));

vi.mock('@stripe/react-stripe-js', () => ({
  Elements: ({ children }: { readonly children: ComponentChildren }) => <>{children}</>,
  PaymentElement: ({ onReady }: { readonly onReady?: () => void }) => {
    useEffect(() => {
      onReady?.();
    }, []);
    return <div data-testid="stripe-payment-element" />;
  },
  useStripe: () => mockStripeInstance,
  useElements: () => ({}),
}));

import { OrderDetailView } from './OrderDetailView';

const ORDER_ID = '11111111-1111-4111-8111-111111111111';
const originalLocation = window.location;

function mockLocation(pathname = '/order.html', search = `?id=${ORDER_ID}`) {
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

function makeOrder(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: ORDER_ID,
    status: 'PendingPayment',
    total: 95,
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-01T10:05:00Z',
    address: '100 Market St, Springfield',
    cancelledBy: null,
    cancelReason: null,
    items: [
      {
        productName: 'Wool Coat',
        variantLabel: 'Size: M',
        imageUrl: 'https://example.com/coat.jpg',
        unitPrice: 95,
        quantity: 1,
        lineTotal: 95,
      },
    ],
    payment: {
      status: 'Pending',
      paidAt: null,
    },
    ...overrides,
  };
}

beforeEach(() => {
  clearResourceCache();
  resetAuthCoordinationForTests();
  ensureHttpAuthConfigured();
  mockConfirmPayment.mockReset();
  mockConfirmPayment.mockResolvedValue({ paymentIntent: { status: 'succeeded' } });
  sessionState.value = {
    status: 'authenticated',
    accessToken: 'tok',
    expiresAt: Date.now() + 10 * 60_000,
    isAdmin: false,
    name: 'Clara',
    email: 'clara@example.com',
  };
  mockLocation('/order.html', `?id=${ORDER_ID}`);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: originalLocation,
  });
});

describe('OrderDetailView', () => {
  it('renders cancelled order details including cancelledBy and cancelReason', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockResolvedValueOnce(
        jsonResponse(
          makeOrder({
            status: 'Cancelled',
            cancelledBy: 'Admin',
            cancelReason: 'Requested refund',
            payment: {
              status: 'Paid',
              paidAt: '2026-12-01T10:02:00Z',
            },
          }),
        ),
      ),
    );

    render(<OrderDetailView />);

    await waitFor(() => {
      expect(screen.getByText('Order cancelled')).toBeTruthy();
    });
    expect(screen.getByText('Requested refund')).toBeTruthy();
    expect(screen.getByText(/Admin/)).toBeTruthy();
    expect(screen.getByText('Wool Coat')).toBeTruthy();
    expect(screen.getByText('100 Market St, Springfield')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Continue payment' })).toBeNull();
  });

  it('shows not-found message on 404 or missing/invalid id', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(jsonResponse({ status: 404, title: 'Not Found' }, 404)),
    );

    render(<OrderDetailView />);

    await waitFor(() => {
      expect(screen.getByText('Order not found')).toBeTruthy();
    });

    cleanup();
    mockLocation('/order.html', '?id=invalid-guid');
    render(<OrderDetailView />);
    expect(screen.getByText('Order ID missing')).toBeTruthy();
  });

  it('polls every 2 seconds until Confirmed and stops polling', async () => {
    vi.useFakeTimers();
    mockLocation('/order.html', `?id=${ORDER_ID}&confirming=1`);

    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(makeOrder()))
      .mockResolvedValueOnce(
        jsonResponse(
          makeOrder({
            status: 'Confirmed',
            payment: { status: 'Paid', paidAt: '2026-12-01T10:06:00Z' },
          }),
        ),
      );
    vi.stubGlobal('fetch', fetchMock);

    render(<OrderDetailView />);

    await vi.advanceTimersByTimeAsync(0);
    expect(screen.getByText('Confirming payment')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(2_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Order confirmed')).toBeTruthy();
    expect(screen.queryByText('Confirming payment')).toBeNull();

    // No further polling requests after confirmation
    await vi.advanceTimersByTimeAsync(6_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('shows Still processing after 30 seconds and allows manual Refresh status', async () => {
    vi.useFakeTimers();
    mockLocation('/order.html', `?id=${ORDER_ID}&confirming=1`);

    let confirmedOnServer = false;
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(() => {
      if (!confirmedOnServer) {
        return Promise.resolve(jsonResponse(makeOrder()));
      }
      return Promise.resolve(
        jsonResponse(
          makeOrder({
            status: 'Confirmed',
            payment: { status: 'Paid', paidAt: '2026-12-01T10:08:00Z' },
          }),
        ),
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<OrderDetailView />);

    await vi.advanceTimersByTimeAsync(0);
    expect(screen.getByText('Confirming payment')).toBeTruthy();

    await vi.advanceTimersByTimeAsync(32_000);
    expect(screen.getByText('Still processing')).toBeTruthy();

    const callsAtTimeout = fetchMock.mock.calls.length;
    confirmedOnServer = true;
    fireEvent.click(screen.getByRole('button', { name: 'Refresh status' }));
    await vi.advanceTimersByTimeAsync(0);

    expect(fetchMock.mock.calls.length).toBeGreaterThan(callsAtTimeout);
    expect(screen.getByText('Order confirmed')).toBeTruthy();
  });

  it('keeps Still processing banner visible when manual refresh fails', async () => {
    vi.useFakeTimers();
    mockLocation('/order.html', `?id=${ORDER_ID}&confirming=1`);

    let failManualRefresh = false;
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(() => {
      if (failManualRefresh) {
        return Promise.resolve(jsonResponse({ status: 500, title: 'Server Error' }, 500));
      }
      return Promise.resolve(jsonResponse(makeOrder()));
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<OrderDetailView />);

    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(32_000);
    expect(screen.getByText('Still processing')).toBeTruthy();

    failManualRefresh = true;
    fireEvent.click(screen.getByRole('button', { name: 'Refresh status' }));
    await vi.advanceTimersByTimeAsync(0);

    expect(screen.getByText('Still processing')).toBeTruthy();
  });

  it('cleans up polling timer on unmount', async () => {
    vi.useFakeTimers();
    mockLocation('/order.html', `?id=${ORDER_ID}&confirming=1`);

    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(makeOrder()));
    vi.stubGlobal('fetch', fetchMock);

    const view = render(<OrderDetailView />);
    await vi.advanceTimersByTimeAsync(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    view.unmount();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('allows continuing payment for a PendingPayment order via PaymentElement and starts polling', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(makeOrder()))
      .mockResolvedValueOnce(
        jsonResponse({
          paymentId: 'pay-1',
          orderId: ORDER_ID,
          provider: 'Stripe',
          providerRef: 'pi_1',
          clientSecret: 'pi_1_secret',
        }),
      );
    vi.stubGlobal('fetch', fetchMock);

    render(<OrderDetailView />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Continue payment' })).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Continue payment' }));

    await waitFor(() => {
      expect(screen.getByTestId('stripe-payment-element')).toBeTruthy();
      expect((screen.getByRole('button', { name: 'Pay now' }) as HTMLButtonElement).disabled).toBe(
        false,
      );
    });
    expect(
      fetchMock.mock.calls.some(
        ([url, init]) =>
          String(url).endsWith(`/api/orders/${ORDER_ID}/pay`) && init?.method === 'POST',
      ),
    ).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Pay now' }));

    await waitFor(() => {
      expect(screen.getByText('Confirming payment')).toBeTruthy();
    });
  });
});
