import { describe, expect, it } from 'vitest';
import {
  buildAdminOrdersCacheKey,
  countAdminOrdersActiveFilters,
  DEFAULT_ADMIN_ORDERS_QUERY,
  parseAdminOrderId,
  parseAdminOrdersQuery,
  serializeAdminOrdersQuery,
  toAdminOrdersApiParams,
  validateAdminOrdersDateRange,
  validateCancelOrderReason,
} from './admin-orders-query';

describe('admin-orders-query', () => {
  it('parses valid query params and ignores invalid status or dates', () => {
    const parsed = parseAdminOrdersQuery(
      '?page=3&status=InProgress&createdFrom=2026-12-01&createdTo=2026-12-05&search=alice',
    );
    expect(parsed).toEqual({
      page: 3,
      status: 'InProgress',
      createdFrom: '2026-12-01',
      createdTo: '2026-12-05',
      search: 'alice',
    });

    const sanitized = parseAdminOrdersQuery(
      '?page=0&status=Unknown&createdFrom=2026-02-30&createdTo=bad&search=%20',
    );
    expect(sanitized).toEqual(DEFAULT_ADMIN_ORDERS_QUERY);
  });

  it('serializes non-default query state cleanly', () => {
    const qs = serializeAdminOrdersQuery({
      page: 2,
      status: 'Confirmed',
      createdFrom: '2026-12-01',
      createdTo: '2026-12-06',
      search: 'ord-1',
    }).toString();

    expect(qs).toBe(
      'page=2&status=Confirmed&createdFrom=2026-12-01&createdTo=2026-12-06&search=ord-1',
    );
    expect(serializeAdminOrdersQuery(DEFAULT_ADMIN_ORDERS_QUERY).toString()).toBe('');
  });

  it('validates date ranges and converts to full UTC day boundaries', () => {
    expect(validateAdminOrdersDateRange('2026-12-01', '2026-12-06')).toBeNull();
    expect(validateAdminOrdersDateRange('2026-12-10', '2026-12-01')).toBe(
      'Start date cannot be after end date.',
    );

    const apiParams = toAdminOrdersApiParams(
      {
        page: 1,
        status: 'Paid' as never,
        createdFrom: '2026-12-01',
        createdTo: '2026-12-06',
        search: 'bob',
      },
      12,
    );
    expect(apiParams.createdFrom).toBe('2026-12-01T00:00:00.000Z');
    expect(apiParams.createdTo).toBe('2026-12-06T23:59:59.999Z');
    expect(apiParams.search).toBe('bob');
    expect(countAdminOrdersActiveFilters({ ...DEFAULT_ADMIN_ORDERS_QUERY, search: 'x' })).toBe(1);
    expect(buildAdminOrdersCacheKey(DEFAULT_ADMIN_ORDERS_QUERY, 12)).toBe('admin-orders:ps=12:');
  });

  it('validates admin order detail guid and cancel reason length', () => {
    expect(parseAdminOrderId('?id=11111111-1111-4111-8111-111111111111').isValidId).toBe(true);
    expect(parseAdminOrderId('?id=bad').isValidId).toBe(false);

    expect(validateCancelOrderReason('   ')).toBe('Cancellation reason is required.');
    expect(validateCancelOrderReason('x'.repeat(301))).toBe(
      'Cancellation reason must be 300 characters or fewer.',
    );
    expect(validateCancelOrderReason('Customer requested cancel')).toBeUndefined();
  });
});
