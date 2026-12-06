import { describe, expect, it } from 'vitest';
import {
  formatDateTime,
  formatUtcDateInput,
  getUtcDaysAgoDateInput,
  isValidIsoDateInput,
  toUtcEndOfDayIso,
  toUtcStartOfDayIso,
} from './date';

describe('date formatters and UTC helpers', () => {
  it('validates strict YYYY-MM-DD calendar dates', () => {
    expect(isValidIsoDateInput('2026-12-06')).toBe(true);
    expect(isValidIsoDateInput('2024-02-29')).toBe(true);
    expect(isValidIsoDateInput('2025-02-29')).toBe(false);
    expect(isValidIsoDateInput('2026-13-01')).toBe(false);
    expect(isValidIsoDateInput('2026/12/06')).toBe(false);
  });

  it('produces exact UTC day start and end timestamps', () => {
    expect(toUtcStartOfDayIso('2026-12-01')).toBe('2026-12-01T00:00:00.000Z');
    expect(toUtcEndOfDayIso('2026-12-01')).toBe('2026-12-01T23:59:59.999Z');
  });

  it('computes UTC date inputs relative to a reference Date', () => {
    const ref = new Date('2026-03-03T18:00:00.000Z');
    expect(formatUtcDateInput(ref)).toBe('2026-03-03');
    expect(getUtcDaysAgoDateInput(3, ref)).toBe('2026-02-28');
  });

  it('formats valid ISO timestamps and passes through invalid strings', () => {
    const formatted = formatDateTime('2026-12-01T10:30:00Z', 'en-US');
    expect(formatted).toContain('2026');
    expect(formatDateTime('not-a-date', 'en-US')).toBe('not-a-date');
  });
});
