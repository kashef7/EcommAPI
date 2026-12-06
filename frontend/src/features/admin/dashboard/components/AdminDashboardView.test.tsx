import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ensureHttpAuthConfigured, resetAuthCoordinationForTests } from '@/core/auth/refresh';
import { sessionState } from '@/core/auth/session';
import { clearResourceCache } from '@/core/data/useResource';
import { AdminDashboardView } from './AdminDashboardView';

const originalLocation = window.location;

function mockLocation(pathname = '/admin/dashboard.html', search = '') {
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

const SAMPLE_STATS = {
  totalOrders: 10,
  byStatus: [
    { status: 'PendingPayment', count: 1, percentage: 10 },
    { status: 'Confirmed', count: 3, percentage: 30 },
    { status: 'InProgress', count: 2, percentage: 20 },
    { status: 'Delivered', count: 3, percentage: 30 },
    { status: 'Cancelled', count: 1, percentage: 10 },
  ],
  byCategory: [
    { categoryId: 'cat-1', name: 'Outerwear', orderCount: 7, percentage: 70 },
    { categoryId: 'cat-2', name: 'Accessories', orderCount: 5, percentage: 50 },
  ],
  byTag: [
    { tagId: 'tag-1', name: 'Featured', orderCount: 8, percentage: 80 },
    { tagId: 'tag-2', name: 'Winter', orderCount: 6, percentage: 60 },
  ],
};

beforeEach(() => {
  clearResourceCache();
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
  mockLocation('/admin/dashboard.html', '');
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

describe('AdminDashboardView', () => {
  it('renders total orders, all five status counts/percentages, categories, tags, and multi-match note', async () => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockResolvedValueOnce(jsonResponse(SAMPLE_STATS)));

    render(<AdminDashboardView />);

    await waitFor(() => {
      expect(screen.getByText('Orders by status')).toBeTruthy();
    });

    expect(screen.getByText('10')).toBeTruthy();
    expect(screen.getByText('Pending payment')).toBeTruthy();
    expect(screen.getByText('Confirmed')).toBeTruthy();
    expect(screen.getByText('In progress')).toBeTruthy();
    expect(screen.getByText('Delivered')).toBeTruthy();
    expect(screen.getByText('Cancelled')).toBeTruthy();
    expect(screen.getByText('Outerwear')).toBeTruthy();
    expect(screen.getByText('70%')).toBeTruthy();
    expect(screen.getByText('Featured')).toBeTruthy();
    expect(screen.getByText('80%')).toBeTruthy();
    expect(screen.getByText(/can exceed 100% in total/i)).toBeTruthy();
  });

  it('switches date presets and validates custom date range', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(SAMPLE_STATS));
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminDashboardView />);

    await waitFor(() => {
      expect(screen.getByText('Orders by status')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'All time' }));

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(([url]) => String(url).endsWith('/api/admin/dashboard')),
      ).toBe(true);
    });

    fireEvent.click(screen.getByRole('button', { name: 'Last 7 days' }));

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.filter(([url]) => String(url).includes('/api/admin/dashboard?'))
          .length,
      ).toBeGreaterThanOrEqual(2);
    });

    const callsBeforeInvalid = fetchMock.mock.calls.length;
    fireEvent.change(screen.getByLabelText('From (UTC)'), { target: { value: '2026-12-20' } });
    fireEvent.change(screen.getByLabelText('To (UTC)'), { target: { value: '2026-12-10' } });

    await waitFor(() => {
      expect(screen.getByText('Start date cannot be after end date.')).toBeTruthy();
    });
    expect(fetchMock).toHaveBeenCalledTimes(callsBeforeInvalid);
  });

  it('renders ErrorState when dashboard load fails and recovers on retry', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ status: 500, title: 'Server Error' }, 500))
      .mockResolvedValueOnce(
        jsonResponse({
          totalOrders: 0,
          byStatus: [
            { status: 'PendingPayment', count: 0, percentage: 0 },
            { status: 'Confirmed', count: 0, percentage: 0 },
            { status: 'InProgress', count: 0, percentage: 0 },
            { status: 'Delivered', count: 0, percentage: 0 },
            { status: 'Cancelled', count: 0, percentage: 0 },
          ],
          byCategory: [],
          byTag: [],
        }),
      );
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminDashboardView />);

    await waitFor(() => {
      expect(screen.getByText('Could not load dashboard metrics')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    await waitFor(() => {
      expect(screen.getByText('No category orders found in this date range.')).toBeTruthy();
    });
    expect(screen.getByText('No tagged orders found in this date range.')).toBeTruthy();
  });
});
