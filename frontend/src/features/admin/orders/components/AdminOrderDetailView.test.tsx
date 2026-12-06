import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ensureHttpAuthConfigured, resetAuthCoordinationForTests } from '@/core/auth/refresh';
import { sessionState } from '@/core/auth/session';
import { clearResourceCache } from '@/core/data/useResource';
import { clearToasts } from '@/ui/Toast/toast-store';
import { AdminOrderDetailView } from './AdminOrderDetailView';

const ORDER_ID = '11111111-1111-4111-8111-111111111111';
const originalLocation = window.location;

function mockLocation(pathname = '/admin/order.html', search = `?id=${ORDER_ID}`) {
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: {
      ...originalLocation,
      pathname,
      search,
      href: `http://localhost:5173${pathname}${search}`,
      origin: 'http://localhost:5173',
      replace: vi.fn(),
      assign: vi.fn(),
    },
  });
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function makeAdminDetail(status: string = 'Confirmed', paymentStatus: string = 'Paid') {
  return {
    customerEmail: 'alice@example.com',
    customerName: 'Alice',
    order: {
      id: ORDER_ID,
      status,
      total: 150,
      createdAt: '2026-12-01T10:00:00Z',
      updatedAt: '2026-12-01T10:05:00Z',
      address: '42 Royal Road',
      cancelledBy: status === 'Cancelled' ? 'Admin' : null,
      cancelReason: status === 'Cancelled' ? 'Out of stock' : null,
      items: [
        {
          productName: 'Silk Scarf',
          variantLabel: 'Color: Gold',
          imageUrl: null,
          unitPrice: 75,
          quantity: 2,
          lineTotal: 150,
        },
      ],
      payment: {
        status: paymentStatus,
        paidAt: paymentStatus === 'Paid' ? '2026-12-01T10:02:00Z' : null,
      },
    },
  };
}

beforeEach(() => {
  clearResourceCache();
  clearToasts();
  resetAuthCoordinationForTests();
  ensureHttpAuthConfigured();
  sessionState.value = {
    status: 'authenticated',
    accessToken: 'admin-tok',
    expiresAt: Date.now() + 10 * 60_000,
    isAdmin: true,
    name: 'Admin',
    email: 'admin@example.com',
  };
  mockLocation('/admin/order.html', `?id=${ORDER_ID}`);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  clearToasts();
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: originalLocation,
  });
});

describe('AdminOrderDetailView', () => {
  it('displays customer metadata, items, and supports advance and cancel with paid warning', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(makeAdminDetail('Confirmed', 'Paid')))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(jsonResponse(makeAdminDetail('InProgress', 'Paid')))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(jsonResponse(makeAdminDetail('Cancelled', 'Paid')));
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminOrderDetailView />);

    await waitFor(() => {
      expect(screen.getByText('alice@example.com')).toBeTruthy();
    });
    expect(screen.getByText('Silk Scarf')).toBeTruthy();
    expect(screen.getByText('42 Royal Road')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Start progress' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Mark delivered' })).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(
      screen.getByText('This order was paid. The payment is not refunded automatically.'),
    ).toBeTruthy();

    fireEvent.input(screen.getByLabelText(/Cancellation reason/i), {
      target: { value: 'Out of stock' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm cancellation' }));

    await waitFor(() => {
      expect(screen.getByText('Order cancelled')).toBeTruthy();
    });
    expect(screen.getByText('Out of stock')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull();
  });

  it('shows not-found state on 404 and invalid ID', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockResolvedValueOnce(jsonResponse({ status: 404 }, 404)),
    );

    render(<AdminOrderDetailView />);

    await waitFor(() => {
      expect(screen.getByText('Order not found')).toBeTruthy();
    });

    cleanup();
    mockLocation('/admin/order.html', '?id=bad-id');
    render(<AdminOrderDetailView />);
    expect(screen.getByText('Order ID missing')).toBeTruthy();
  });
});
