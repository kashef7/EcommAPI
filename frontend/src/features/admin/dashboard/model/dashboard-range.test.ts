import { describe, expect, it } from 'vitest';
import {
  clampBarPercentage,
  formatPercentage,
  getPresetRange,
  parseDashboardRange,
  serializeDashboardRange,
  toDashboardApiParams,
  validateDashboardDateRange,
} from './dashboard-range';

const FIXED_NOW = new Date('2026-12-15T14:30:00.000Z');

describe('dashboard-range', () => {
  it('computes UTC presets for last7, last30, and all time', () => {
    expect(getPresetRange('last7', FIXED_NOW)).toEqual({
      preset: 'last7',
      createdFrom: '2026-12-09',
      createdTo: '2026-12-15',
    });

    expect(getPresetRange('last30', FIXED_NOW)).toEqual({
      preset: 'last30',
      createdFrom: '2026-11-16',
      createdTo: '2026-12-15',
    });

    expect(getPresetRange('all', FIXED_NOW)).toEqual({
      preset: 'all',
      createdFrom: '',
      createdTo: '',
    });
  });

  it('parses and serializes URL search params cleanly', () => {
    expect(parseDashboardRange('', FIXED_NOW).preset).toBe('last30');
    expect(parseDashboardRange('?preset=all', FIXED_NOW)).toEqual({
      preset: 'all',
      createdFrom: '',
      createdTo: '',
    });
    expect(parseDashboardRange('?createdFrom=2026-12-01&createdTo=2026-12-05', FIXED_NOW)).toEqual({
      preset: 'custom',
      createdFrom: '2026-12-01',
      createdTo: '2026-12-05',
    });

    expect(serializeDashboardRange(getPresetRange('last30', FIXED_NOW)).toString()).toBe('');
    expect(serializeDashboardRange(getPresetRange('all', FIXED_NOW)).toString()).toBe('preset=all');
    expect(
      serializeDashboardRange({
        preset: 'custom',
        createdFrom: '2026-12-01',
        createdTo: '2026-12-05',
      }).toString(),
    ).toBe('preset=custom&createdFrom=2026-12-01&createdTo=2026-12-05');
  });

  it('validates ranges and emits UTC boundary params', () => {
    expect(validateDashboardDateRange('2026-12-01', '2026-12-10')).toBeNull();
    expect(validateDashboardDateRange('2026-12-12', '2026-12-10')).toBe(
      'Start date cannot be after end date.',
    );

    expect(
      toDashboardApiParams({
        preset: 'custom',
        createdFrom: '2026-12-01',
        createdTo: '2026-12-05',
      }),
    ).toEqual({
      createdFrom: '2026-12-01T00:00:00.000Z',
      createdTo: '2026-12-05T23:59:59.999Z',
    });

    expect(toDashboardApiParams({ preset: 'all', createdFrom: '', createdTo: '' })).toEqual({});
  });

  it('clamps bar width percentages and formats display percentages', () => {
    expect(clampBarPercentage(-5)).toBe(0);
    expect(clampBarPercentage(42.3)).toBe(42.3);
    expect(clampBarPercentage(135)).toBe(100);
    expect(clampBarPercentage(Number.NaN)).toBe(0);

    expect(formatPercentage(0)).toBe('0%');
    expect(formatPercentage(40)).toBe('40%');
    expect(formatPercentage(33.333)).toBe('33.3%');
  });
});
