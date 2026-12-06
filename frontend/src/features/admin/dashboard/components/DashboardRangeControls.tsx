import { Button } from '@/ui/Button/Button';
import { FormField } from '@/ui/Form/FormField';
import { Input } from '@/ui/Form/Input';
import { DASHBOARD_COPY } from '../copy';
import type { DashboardPreset, DashboardRangeState } from '../model/dashboard-range';
import styles from './AdminDashboardView.module.css';

export interface DashboardRangeControlsProps {
  readonly range: DashboardRangeState;
  readonly onSelectPreset: (preset: Exclude<DashboardPreset, 'custom'>) => void;
  readonly onCreatedFromChange: (value: string) => void;
  readonly onCreatedToChange: (value: string) => void;
}

export function DashboardRangeControls({
  range,
  onSelectPreset,
  onCreatedFromChange,
  onCreatedToChange,
}: DashboardRangeControlsProps) {
  return (
    <section aria-label={DASHBOARD_COPY.range.presetsLabel} class={styles.rangeCard}>
      <div class={styles.rangeTopRow}>
        <div class={styles.presetGroup} role="group" aria-label={DASHBOARD_COPY.range.presetsLabel}>
          <Button
            variant={range.preset === 'last7' ? 'primary' : 'secondary'}
            size="md"
            aria-pressed={range.preset === 'last7'}
            onClick={() => onSelectPreset('last7')}
          >
            {DASHBOARD_COPY.range.last7}
          </Button>
          <Button
            variant={range.preset === 'last30' ? 'primary' : 'secondary'}
            size="md"
            aria-pressed={range.preset === 'last30'}
            onClick={() => onSelectPreset('last30')}
          >
            {DASHBOARD_COPY.range.last30}
          </Button>
          <Button
            variant={range.preset === 'all' ? 'primary' : 'secondary'}
            size="md"
            aria-pressed={range.preset === 'all'}
            onClick={() => onSelectPreset('all')}
          >
            {DASHBOARD_COPY.range.allTime}
          </Button>
        </div>
        <p class={styles.rangeCaption}>
          {range.preset === 'all' && !range.createdFrom && !range.createdTo
            ? DASHBOARD_COPY.range.showingAllTime
            : DASHBOARD_COPY.range.showingRange(range.createdFrom, range.createdTo)}
        </p>
      </div>

      <div class={styles.customInputs}>
        <FormField label={DASHBOARD_COPY.range.fromLabel}>
          {(a11yProps) => (
            <Input
              {...a11yProps}
              type="date"
              value={range.createdFrom}
              onChange={(event) =>
                onCreatedFromChange((event.currentTarget as HTMLInputElement).value)
              }
            />
          )}
        </FormField>
        <FormField label={DASHBOARD_COPY.range.toLabel}>
          {(a11yProps) => (
            <Input
              {...a11yProps}
              type="date"
              value={range.createdTo}
              onChange={(event) =>
                onCreatedToChange((event.currentTarget as HTMLInputElement).value)
              }
            />
          )}
        </FormField>
      </div>
    </section>
  );
}
