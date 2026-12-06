import {
  formatUtcDateInput,
  getUtcDaysAgoDateInput,
  isValidIsoDateInput,
  toUtcEndOfDayIso,
  toUtcStartOfDayIso,
} from '@/core/format/date';

export type DashboardPreset = 'last7' | 'last30' | 'all' | 'custom';

export interface DashboardRangeState {
  readonly preset: DashboardPreset;
  readonly createdFrom: string;
  readonly createdTo: string;
}

const VALID_PRESETS = new Set<string>(['last7', 'last30', 'all', 'custom']);

export function getPresetRange(
  preset: Exclude<DashboardPreset, 'custom'>,
  now: Date = new Date(),
): DashboardRangeState {
  const today = formatUtcDateInput(now);
  if (preset === 'last7') {
    return {
      preset,
      createdFrom: getUtcDaysAgoDateInput(6, now),
      createdTo: today,
    };
  }
  if (preset === 'last30') {
    return {
      preset,
      createdFrom: getUtcDaysAgoDateInput(29, now),
      createdTo: today,
    };
  }
  return {
    preset: 'all',
    createdFrom: '',
    createdTo: '',
  };
}

export function parseDashboardRange(search: string, now: Date = new Date()): DashboardRangeState {
  const params = new URLSearchParams(search);
  const rawPreset = params.get('preset')?.trim() ?? '';
  const rawFrom = params.get('createdFrom')?.trim() ?? '';
  const rawTo = params.get('createdTo')?.trim() ?? '';

  const createdFrom = isValidIsoDateInput(rawFrom) ? rawFrom : '';
  const createdTo = isValidIsoDateInput(rawTo) ? rawTo : '';

  if (VALID_PRESETS.has(rawPreset)) {
    const preset = rawPreset as DashboardPreset;
    if (preset !== 'custom') {
      return getPresetRange(preset, now);
    }
    return {
      preset: 'custom',
      createdFrom,
      createdTo,
    };
  }

  if (createdFrom || createdTo) {
    return {
      preset: 'custom',
      createdFrom,
      createdTo,
    };
  }

  return getPresetRange('last30', now);
}

export function serializeDashboardRange(state: DashboardRangeState): URLSearchParams {
  const params = new URLSearchParams();
  if (state.preset !== 'last30') {
    params.set('preset', state.preset);
  }
  if (state.preset === 'custom') {
    if (state.createdFrom) {
      params.set('createdFrom', state.createdFrom);
    }
    if (state.createdTo) {
      params.set('createdTo', state.createdTo);
    }
  }
  return params;
}

export function validateDashboardDateRange(createdFrom: string, createdTo: string): string | null {
  if (createdFrom && !isValidIsoDateInput(createdFrom)) {
    return 'From date must be a valid YYYY-MM-DD date.';
  }
  if (createdTo && !isValidIsoDateInput(createdTo)) {
    return 'To date must be a valid YYYY-MM-DD date.';
  }
  if (createdFrom && createdTo && createdFrom > createdTo) {
    return 'Start date cannot be after end date.';
  }
  return null;
}

export function toDashboardApiParams(state: DashboardRangeState): {
  readonly createdFrom?: string;
  readonly createdTo?: string;
} {
  return {
    ...(state.createdFrom ? { createdFrom: toUtcStartOfDayIso(state.createdFrom) } : {}),
    ...(state.createdTo ? { createdTo: toUtcEndOfDayIso(state.createdTo) } : {}),
  };
}

export function buildDashboardCacheKey(state: DashboardRangeState): string {
  return `admin-dashboard:from=${state.createdFrom}:to=${state.createdTo}`;
}

export function clampBarPercentage(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(100, value));
}

export function formatPercentage(value: number): string {
  if (!Number.isFinite(value)) {
    return '0%';
  }
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
}
