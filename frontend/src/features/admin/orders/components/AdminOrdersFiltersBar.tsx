import { ALL_ORDER_STATUSES, type OrderStatusValue } from '@/core/format/order-status';
import { Button } from '@/ui/Button/Button';
import { FormField } from '@/ui/Form/FormField';
import { Input } from '@/ui/Form/Input';
import { SearchInput } from '@/ui/Form/SearchInput';
import { Select } from '@/ui/Form/Select';
import { ADMIN_ORDERS_COPY } from '../copy';
import styles from './AdminOrdersView.module.css';

export interface AdminOrdersFiltersBarProps {
  readonly status: OrderStatusValue | '';
  readonly createdFrom: string;
  readonly createdTo: string;
  readonly searchDraft: string;
  readonly activeFilterCount: number;
  readonly onStatusChange: (value: OrderStatusValue | '') => void;
  readonly onCreatedFromChange: (value: string) => void;
  readonly onCreatedToChange: (value: string) => void;
  readonly onSearchChange: (value: string) => void;
  readonly onClearAll: () => void;
}

export function AdminOrdersFiltersBar({
  status,
  createdFrom,
  createdTo,
  searchDraft,
  activeFilterCount,
  onStatusChange,
  onCreatedFromChange,
  onCreatedToChange,
  onSearchChange,
  onClearAll,
}: AdminOrdersFiltersBarProps) {
  const f = ADMIN_ORDERS_COPY.list.filters;

  return (
    <section aria-label="Order filters" class={styles.toolbar}>
      <FormField label={f.statusLabel}>
        {(a11yProps) => (
          <Select
            {...a11yProps}
            value={status}
            onChange={(event) => {
              onStatusChange(
                (event.currentTarget as HTMLSelectElement).value as OrderStatusValue | '',
              );
            }}
          >
            <option value="">{f.allStatuses}</option>
            {ALL_ORDER_STATUSES.map((optStatus) => (
              <option key={optStatus} value={optStatus}>
                {ADMIN_ORDERS_COPY.orderStatuses[optStatus]}
              </option>
            ))}
          </Select>
        )}
      </FormField>

      <FormField label={f.fromLabel}>
        {(a11yProps) => (
          <Input
            {...a11yProps}
            type="date"
            value={createdFrom}
            onChange={(event) =>
              onCreatedFromChange((event.currentTarget as HTMLInputElement).value)
            }
          />
        )}
      </FormField>

      <FormField label={f.toLabel}>
        {(a11yProps) => (
          <Input
            {...a11yProps}
            type="date"
            value={createdTo}
            onChange={(event) => onCreatedToChange((event.currentTarget as HTMLInputElement).value)}
          />
        )}
      </FormField>

      <FormField label={f.searchLabel}>
        {(a11yProps) => (
          <SearchInput
            {...a11yProps}
            value={searchDraft}
            placeholder={f.searchPlaceholder}
            clearLabel={f.clearSearchLabel}
            onInput={(event) => onSearchChange((event.currentTarget as HTMLInputElement).value)}
            onClear={() => onSearchChange('')}
          />
        )}
      </FormField>

      <div class={styles.toolbarActions}>
        {activeFilterCount > 0 ? (
          <Button variant="secondary" onClick={onClearAll}>
            {f.clearAll}
          </Button>
        ) : null}
      </div>
    </section>
  );
}
