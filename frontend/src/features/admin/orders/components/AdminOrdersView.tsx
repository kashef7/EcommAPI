import { Banner } from '@/ui/Banner/Banner';
import { Button } from '@/ui/Button/Button';
import { EmptyState } from '@/ui/EmptyState/EmptyState';
import { ErrorState } from '@/ui/EmptyState/ErrorState';
import { ClipboardCheck } from '@/ui/Icon/icons';
import { Pagination } from '@/ui/Pagination/Pagination';
import { Skeleton } from '@/ui/Skeleton/Skeleton';
import { toast } from '@/ui/Toast/toast-store';
import { ADMIN_ORDERS_COPY } from '../copy';
import { useAdminOrdersPage } from '../hooks/useAdminOrdersPage';
import { AdminCancelOrderDialog } from './AdminCancelOrderDialog';
import { AdminOrdersFiltersBar } from './AdminOrdersFiltersBar';
import { AdminOrdersTable } from './AdminOrdersTable';
import styles from './AdminOrdersView.module.css';

function AdminOrdersSkeleton() {
  return (
    <div
      class={styles.skeletonStack}
      aria-busy="true"
      aria-label={ADMIN_ORDERS_COPY.list.loadingLabel}
    >
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} class={styles.skeletonCard}>
          <Skeleton variant="text" width="32%" />
          <Skeleton variant="text" width="60%" />
          <Skeleton variant="text" width="22%" />
        </div>
      ))}
    </div>
  );
}

export function AdminOrdersView() {
  const {
    query,
    searchDraft,
    dateRangeError,
    activeFilterCount,
    ordersResource,
    loadErrorMessage,
    actionError,
    dismissActionError,
    busyOrderId,
    cancelTarget,
    cancelError,
    cancelling,
    setStatusFilter,
    setCreatedFrom,
    setCreatedTo,
    setSearchInput,
    clearFilters,
    setPage,
    handleAdvanceOrder,
    openCancelDialog,
    closeCancelDialog,
    handleConfirmCancel,
  } = useAdminOrdersPage();

  const data = ordersResource.data;

  return (
    <div class={styles.page}>
      <header class={styles.header}>
        <p class="rm-eyebrow">{ADMIN_ORDERS_COPY.list.eyebrow}</p>
        <h1 class={styles.pageTitle}>{ADMIN_ORDERS_COPY.list.title}</h1>
        <p class={styles.subtitle}>{ADMIN_ORDERS_COPY.list.subtitle}</p>
      </header>

      <AdminOrdersFiltersBar
        status={query.status}
        createdFrom={query.createdFrom}
        createdTo={query.createdTo}
        searchDraft={searchDraft}
        activeFilterCount={activeFilterCount}
        onStatusChange={setStatusFilter}
        onCreatedFromChange={setCreatedFrom}
        onCreatedToChange={setCreatedTo}
        onSearchChange={setSearchInput}
        onClearAll={clearFilters}
      />

      {dateRangeError ? (
        <Banner variant="warning" title={ADMIN_ORDERS_COPY.list.filters.invalidRangeTitle}>
          {dateRangeError}
        </Banner>
      ) : null}

      {actionError ? (
        <Banner
          variant="danger"
          title={ADMIN_ORDERS_COPY.list.actionErrorTitle}
          onDismiss={dismissActionError}
        >
          {actionError}
        </Banner>
      ) : null}

      {dateRangeError ? null : ordersResource.status === 'loading' && !data ? (
        <AdminOrdersSkeleton />
      ) : ordersResource.status === 'error' && !data ? (
        <ErrorState
          title={ADMIN_ORDERS_COPY.list.loadErrorTitle}
          message={loadErrorMessage ?? ADMIN_ORDERS_COPY.list.loadErrorTitle}
          retryLabel={ADMIN_ORDERS_COPY.list.retryButton}
          onRetry={ordersResource.reload}
        />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          heading={
            activeFilterCount > 0
              ? ADMIN_ORDERS_COPY.list.filteredEmptyTitle
              : ADMIN_ORDERS_COPY.list.emptyTitle
          }
          message={
            activeFilterCount > 0
              ? ADMIN_ORDERS_COPY.list.filteredEmptyDescription
              : ADMIN_ORDERS_COPY.list.emptyDescription
          }
          icon={ClipboardCheck}
          action={
            activeFilterCount > 0 ? (
              <Button variant="secondary" onClick={clearFilters}>
                {ADMIN_ORDERS_COPY.list.filters.clearAll}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div class={styles.resultsBar}>
            <span class={`rm-tabular ${styles.countText}`}>
              {ADMIN_ORDERS_COPY.list.resultsCount(data.items.length, data.totalCount)}
            </span>
          </div>

          <AdminOrdersTable
            orders={data.items}
            busyOrderId={busyOrderId}
            onAdvanceOrder={(order) => {
              void handleAdvanceOrder(order).then((advancedStage) => {
                if (advancedStage) {
                  toast.success(
                    ADMIN_ORDERS_COPY.list.advanceSuccessToast(
                      ADMIN_ORDERS_COPY.orderStatuses[advancedStage],
                    ),
                  );
                }
              });
            }}
            onRequestCancel={openCancelDialog}
          />

          <div class={styles.paginationWrap}>
            <Pagination page={query.page} totalPages={data.totalPages} onPageChange={setPage} />
          </div>
        </>
      )}

      <AdminCancelOrderDialog
        open={cancelTarget !== null}
        orderId={cancelTarget?.id ?? null}
        paymentStatus={cancelTarget?.paymentStatus ?? null}
        submitting={cancelling}
        serverError={cancelError}
        onClose={closeCancelDialog}
        onConfirm={async (reason) => {
          const ok = await handleConfirmCancel(reason);
          if (ok) {
            toast.success(ADMIN_ORDERS_COPY.list.cancelSuccessToast);
          }
        }}
      />
    </div>
  );
}
