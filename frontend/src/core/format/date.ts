import { env } from '@/config/env';

const dateTimeFormatterCache = new Map<string, Intl.DateTimeFormat>();

function getDateTimeFormatter(locale: string): Intl.DateTimeFormat {
  const existing = dateTimeFormatterCache.get(locale);
  if (existing) {
    return existing;
  }
  const formatter = new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  dateTimeFormatterCache.set(locale, formatter);
  return formatter;
}

export function formatDateTime(isoString: string, locale: string = env.locale): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return isoString;
  }
  return getDateTimeFormatter(locale).format(parsed);
}

export function isValidIsoDateInput(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year && utc.getUTCMonth() === month - 1 && utc.getUTCDate() === day
  );
}

export function toUtcStartOfDayIso(dateInput: string): string {
  return `${dateInput}T00:00:00.000Z`;
}

export function toUtcEndOfDayIso(dateInput: string): string {
  return `${dateInput}T23:59:59.999Z`;
}

export function formatUtcDateInput(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getUtcDaysAgoDateInput(daysAgo: number, now: Date = new Date()): string {
  const copy = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  copy.setUTCDate(copy.getUTCDate() - daysAgo);
  return formatUtcDateInput(copy);
}
