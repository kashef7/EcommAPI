import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ensureHttpAuthConfigured, resetAuthCoordinationForTests } from '@/core/auth/refresh';
import { sessionState } from '@/core/auth/session';
import { clearResourceCache } from '@/core/data/useResource';
import { clearToasts } from '@/ui/Toast/toast-store';
import { AdminOrdersView } from './AdminOrdersView';

const originalLocation = window.location;

function mockLocation(pathname = '/admin/orders.html', search = '') {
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

const SAMPLE_ORDERS = {
  items: [
    {
      id: '11111111-1111-4111-8111-111111111111',
      status: 'Confirmed',
      total: 150,
      createdAt: '2026-12-01T10:00:00Z',
      itemCount: 2,
      paymentStatus: 'Paid',
      customerEmail: 'alice@example.com',
      customerName: 'Alice',
    },
    {
      id: '22222222-2222-4222-8222-222222222222',
      status: 'InProgress',
      total: 80,
      createdAt: '2026-12-02T10:00:00Z',
      itemCount: 1,
      paymentStatus: 'Paid',
      customerEmail: 'bob@example.com',
      customerName: 'Bob',
    },
    {
      id: '33333333-3333-4333-8333-333333333333',
      status: 'Delivered',
      total: 60,
      createdAt: '2026-12-03T10:00:00Z',
      itemCount: 1,
      paymentStatus: 'Paid',
      customerEmail: 'carol@example.com',
      customerName: 'Carol',
    },
    {
      id: '44444444-4444-4444-8444-444444444444',
      status: 'PendingPayment',
      total: 45,
      createdAt: '2026-12-04T10:00:00Z',
      itemCount: 1,
      paymentStatus: 'Pending',
      customerEmail: 'dan@example.com',
      customerName: 'Dan',
    },
  ],
  totalCount: 4,
  pageNumber: 1,
  pageSize: 12,
  totalPages: 1,
};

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
  mockLocation('/admin/orders.html', '');
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  clearToasts();
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: originalLocation,
  });
});

describe('AdminOrdersView', () => {
  it('renders rows with status-specific Advance and Cancel actions', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockResolvedValueOnce(jsonResponse(SAMPLE_ORDERS)),
    );

    render(<AdminOrdersView />);

    await waitFor(() => {
      expect(screen.getByText('alice@example.com')).toBeTruthy();
    });

    const rows = screen.getAllByRole('row');
    // Header row + 4 order rows
    expect(rows).toHaveLength(5);

    const confirmedRow = within(rows[1]!);
    expect(confirmedRow.getByRole('button', { name: 'Start progress' })).toBeTruthy();
    expect(confirmedRow.getByRole('button', { name: 'Cancel' })).toBeTruthy();

    const inProgressRow = within(rows[2]!);
    expect(inProgressRow.getByRole('button', { name: 'Mark delivered' })).toBeTruthy();
    expect(inProgressRow.getByRole('button', { name: 'Cancel' })).toBeTruthy();

    const deliveredRow = within(rows[3]!);
    expect(
      deliveredRow.queryByRole('button', { name: /Start progress|Mark delivered/i }),
    ).toBeNull();
    expect(deliveredRow.queryByRole('button', { name: 'Cancel' })).toBeNull();

    const pendingRow = within(rows[4]!);
    expect(pendingRow.queryByRole('button', { name: /Start progress|Mark delivered/i })).toBeNull();
    expect(pendingRow.getByRole('button', { name: 'Cancel' })).toBeTruthy();
  });

  it('filters by status, UTC date range, and debounced search, and blocks invalid date range', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(SAMPLE_ORDERS));
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminOrdersView />);

    await waitFor(() => {
      expect(screen.getByText('alice@example.com')).toBeTruthy();
    });

    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'Confirmed' } });

    await waitFor(() => {
      expect(fetchMock.mock.calls.some(([url]) => String(url).includes('status=Confirmed'))).toBe(
        true,
      );
    });

    fireEvent.change(screen.getByLabelText('From (UTC)'), { target: { value: '2026-12-01' } });
    fireEvent.change(screen.getByLabelText('To (UTC)'), { target: { value: '2026-12-06' } });

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(
          ([url]) =>
            String(url).includes('createdFrom=2026-12-01T00%3A00%3A00.000Z') &&
            String(url).includes('createdTo=2026-12-06T23%3A59%3A59.999Z'),
        ),
      ).toBe(true);
    });

    // Reverse date range shows validation warning without requesting API
    const callsBeforeInvalid = fetchMock.mock.calls.length;
    fireEvent.change(screen.getByLabelText('From (UTC)'), { target: { value: '2026-12-10' } });

    await waitFor(() => {
      expect(screen.getByText('Start date cannot be after end date.')).toBeTruthy();
    });
    expect(fetchMock).toHaveBeenCalledTimes(callsBeforeInvalid);

    // Fix date range and type search
    fireEvent.change(screen.getByLabelText('From (UTC)'), { target: { value: '2026-12-01' } });
    fireEvent.input(screen.getByLabelText('Search'), { target: { value: 'alice' } });

    await waitFor(() => {
      expect(fetchMock.mock.calls.some(([url]) => String(url).includes('search=alice'))).toBe(true);
    });
  });

  it('advances an order and handles 409 errors gracefully', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(SAMPLE_ORDERS))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(jsonResponse(SAMPLE_ORDERS))
      .mockResolvedValueOnce(
        jsonResponse(
          { status: 409, title: 'Invalid Transition', detail: 'Already advanced.' },
          409,
        ),
      )
      .mockResolvedValueOnce(jsonResponse(SAMPLE_ORDERS));
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminOrdersView />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Start progress' })).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Start progress' }));

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(
          ([url, init]) =>
            String(url).endsWith(
              '/api/admin/orders/11111111-1111-4111-8111-111111111111/advance',
            ) && init?.method === 'PATCH',
        ),
      ).toBe(true);
    });

    // Wait for list reload (call 3) before clicking Start progress a second time
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(3);
    });
    fireEvent.click(screen.getByRole('button', { name: 'Start progress' }));

    await waitFor(() => {
      expect(screen.getByText('Already advanced.')).toBeTruthy();
    });
  });

  it('opens cancel dialog with paid warning, enforces reason, and submits cancellation', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(SAMPLE_ORDERS))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(jsonResponse(SAMPLE_ORDERS));
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminOrdersView />);

    await waitFor(() => {
      expect(screen.getByText('alice@example.com')).toBeTruthy();
    });

    const rows = screen.getAllByRole('row');
    // Row 1 is Paid -> warning must appear
    fireEvent.click(within(rows[1]!).getByRole('button', { name: 'Cancel' }));

    expect(
      screen.getByText('This order was paid. The payment is not refunded automatically.'),
    ).toBeTruthy();

    // Empty reason blocked client-side
    fireEvent.click(screen.getByRole('button', { name: 'Confirm cancellation' }));
    expect(screen.getByText('Cancellation reason is required.')).toBeTruthy();

    fireEvent.input(screen.getByLabelText(/Cancellation reason/i), {
      target: { value: 'Customer requested cancellation' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm cancellation' }));

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(
          ([url, init]) =>
            String(url).endsWith('/api/admin/orders/11111111-1111-4111-8111-111111111111/cancel') &&
            init?.method === 'PATCH' &&
            String(init?.body).includes('Customer requested cancellation'),
        ),
      ).toBe(true);
    });
  });

  it('does not show paid refund warning when cancelling an unpaid PendingPayment order', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockResolvedValueOnce(jsonResponse(SAMPLE_ORDERS)),
    );

    render(<AdminOrdersView />);

    await waitFor(() => {
      expect(screen.getByText('dan@example.com')).toBeTruthy();
    });

    const rows = screen.getAllByRole('row');
    fireEvent.click(within(rows[4]!).getByRole('button', { name: 'Cancel' }));

    expect(screen.getByLabelText(/Cancellation reason/i)).toBeTruthy();
    expect(
      screen.queryByText('This order was paid. The payment is not refunded automatically.'),
    ).toBeNull();
  });

  it('surfaces server 400 validation errors on Reason inside the cancel dialog', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(SAMPLE_ORDERS))
      .mockResolvedValueOnce(
        jsonResponse(
          {
            status: 400,
            title: 'Validation Failed',
            errors: { Reason: ['Cancellation reason contains unsupported characters.'] },
          },
          400,
        ),
      );
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminOrdersView />);

    await waitFor(() => {
      expect(screen.getByText('dan@example.com')).toBeTruthy();
    });

    const rows = screen.getAllByRole('row');
    fireEvent.click(within(rows[4]!).getByRole('button', { name: 'Cancel' }));
    fireEvent.input(screen.getByLabelText(/Cancellation reason/i), {
      target: { value: 'Invalid?' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm cancellation' }));

    await waitFor(() => {
      expect(screen.getByText('Cancellation reason contains unsupported characters.')).toBeTruthy();
    });
  });
});
