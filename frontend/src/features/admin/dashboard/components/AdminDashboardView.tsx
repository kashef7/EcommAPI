import { Banner } from '@/ui/Banner/Banner';
import { ErrorState } from '@/ui/EmptyState/ErrorState';
import { Skeleton } from '@/ui/Skeleton/Skeleton';
import { DASHBOARD_COPY } from '../copy';
import { useAdminDashboardPage } from '../hooks/useAdminDashboardPage';
import styles from './AdminDashboardView.module.css';
import { DashboardBreakdownSection } from './DashboardBreakdownSection';
import { DashboardRangeControls } from './DashboardRangeControls';

function DashboardSkeleton() {
  return (
    <div class={styles.skeletonStack} aria-busy="true" aria-label={DASHBOARD_COPY.loadingLabel}>
      <div class={styles.skeletonCard}>
        <Skeleton variant="title" width="180px" />
        <Skeleton variant="text" width="100px" />
      </div>
      <div class={styles.skeletonCard}>
        <Skeleton variant="title" width="220px" />
        <Skeleton variant="block" height="140px" />
      </div>
    </div>
  );
}

export function AdminDashboardView() {
  const {
    range,
    dateRangeError,
    statsResource,
    errorMessage,
    selectPreset,
    setCreatedFrom,
    setCreatedTo,
  } = useAdminDashboardPage();

  const stats = statsResource.data;

  return (
    <div class={styles.page}>
      <header class={styles.header}>
        <p class="rm-eyebrow">{DASHBOARD_COPY.eyebrow}</p>
        <h1>{DASHBOARD_COPY.title}</h1>
        <p class={styles.subtitle}>{DASHBOARD_COPY.subtitle}</p>
      </header>

      <DashboardRangeControls
        range={range}
        onSelectPreset={selectPreset}
        onCreatedFromChange={setCreatedFrom}
        onCreatedToChange={setCreatedTo}
      />

      {dateRangeError ? (
        <Banner variant="warning" title={DASHBOARD_COPY.range.invalidRangeTitle}>
          {dateRangeError}
        </Banner>
      ) : null}

      {dateRangeError ? null : statsResource.status === 'loading' && !stats ? (
        <DashboardSkeleton />
      ) : statsResource.status === 'error' && !stats ? (
        <ErrorState
          title={DASHBOARD_COPY.loadErrorTitle}
          message={errorMessage ?? DASHBOARD_COPY.loadErrorTitle}
          retryLabel={DASHBOARD_COPY.retryButton}
          onRetry={statsResource.reload}
        />
      ) : stats ? (
        <DashboardBreakdownSection stats={stats} />
      ) : null}
    </div>
  );
}
