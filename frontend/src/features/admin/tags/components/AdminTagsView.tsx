import type { JSX } from 'preact';
import { LIMITS } from '@/core/validation/validators';
import { Banner } from '@/ui/Banner/Banner';
import { Button } from '@/ui/Button/Button';
import { Card } from '@/ui/Card/Card';
import { ConfirmDialog } from '@/ui/Dialog/ConfirmDialog';
import { EmptyState } from '@/ui/EmptyState/EmptyState';
import { ErrorState } from '@/ui/EmptyState/ErrorState';
import { FormField } from '@/ui/Form/FormField';
import { Input } from '@/ui/Form/Input';
import { Icon } from '@/ui/Icon/Icon';
import { Plus } from '@/ui/Icon/icons';
import { Skeleton } from '@/ui/Skeleton/Skeleton';
import { toast } from '@/ui/Toast/toast-store';
import { ADMIN_TAGS_COPY } from '../copy';
import { useAdminTags } from '../hooks/useAdminTags';
import { AdminTagRow } from './AdminTagRow';
import styles from './AdminTagsView.module.css';

function TagsListSkeleton() {
  return (
    <div class={styles.skeletonStack} aria-busy="true" aria-label={ADMIN_TAGS_COPY.loadingLabel}>
      {[0, 1, 2, 3].map((idx) => (
        <div key={idx} class={styles.skeletonRow}>
          <Skeleton variant="text" width="55%" />
          <Skeleton variant="block" width="92px" height="44px" />
        </div>
      ))}
    </div>
  );
}

export function AdminTagsView() {
  const {
    tagsResource,
    loadErrorMessage,
    newName,
    createFieldError,
    createFormErrors,
    createInputRef,
    creating,
    onNewNameChange,
    onNewNameBlur,
    submitCreate,
    editingId,
    editValue,
    editError,
    editInputRef,
    renaming,
    startRename,
    cancelRename,
    onEditValueChange,
    submitRename,
    deleteTarget,
    deleting,
    conflictBanner,
    dismissConflictBanner,
    requestDelete,
    cancelDelete,
    confirmDelete,
  } = useAdminTags();

  const tags = tagsResource.data ?? [];
  const countText =
    tags.length === 1 ? ADMIN_TAGS_COPY.countSingular : ADMIN_TAGS_COPY.countPlural(tags.length);

  async function handleCreateSubmit(event: JSX.TargetedEvent<HTMLFormElement>) {
    event.preventDefault();
    const outcome = await submitCreate();
    if (outcome.ok) {
      toast.success(ADMIN_TAGS_COPY.toasts.created);
    }
  }

  async function handleConfirmDelete() {
    const outcome = await confirmDelete();
    if (outcome.ok) {
      toast.success(ADMIN_TAGS_COPY.toasts.deleted);
    } else if (outcome.message) {
      toast.error(outcome.message);
    }
  }

  return (
    <div class={styles.page}>
      <header class={styles.header}>
        <p class="rm-eyebrow">{ADMIN_TAGS_COPY.eyebrow}</p>
        <h1>{ADMIN_TAGS_COPY.title}</h1>
        <p class={styles.subtitle}>{ADMIN_TAGS_COPY.subtitle}</p>
        <hr class="rm-ornament rm-ornament--diamond" aria-hidden="true" />
      </header>

      {conflictBanner ? (
        <Banner
          variant="danger"
          title={ADMIN_TAGS_COPY.conflictBannerTitle}
          dismissLabel={ADMIN_TAGS_COPY.dismissBannerLabel}
          onDismiss={dismissConflictBanner}
        >
          {conflictBanner}
        </Banner>
      ) : null}

      <div class={styles.grid}>
        <Card as="section" padding="lg">
          <h2 class={styles.cardHeading}>{ADMIN_TAGS_COPY.newForm.heading}</h2>

          <form
            class={styles.createForm}
            noValidate
            onSubmit={(event) => {
              void handleCreateSubmit(event);
            }}
          >
            {createFormErrors.length > 0 ? (
              <Banner variant="danger" title={ADMIN_TAGS_COPY.newForm.errorSummaryTitle}>
                {createFormErrors.length === 1 ? (
                  <span>{createFormErrors[0]}</span>
                ) : (
                  <ul class={styles.errorList}>
                    {createFormErrors.map((message) => (
                      <li key={message}>{message}</li>
                    ))}
                  </ul>
                )}
              </Banner>
            ) : null}

            <FormField
              label={ADMIN_TAGS_COPY.newForm.fieldLabel}
              hint={ADMIN_TAGS_COPY.newForm.hint}
              {...(createFieldError ? { error: createFieldError } : {})}
              required
            >
              <Input
                type="text"
                name="tagName"
                maxLength={LIMITS.tagNameMax}
                placeholder={ADMIN_TAGS_COPY.newForm.placeholder}
                value={newName}
                inputRef={createInputRef}
                onInput={(event) => onNewNameChange(event.currentTarget.value)}
                onBlur={onNewNameBlur}
              />
            </FormField>

            <div>
              <Button
                type="submit"
                variant="primary"
                loading={creating}
                leadingIcon={<Icon icon={Plus} size={16} />}
              >
                {creating
                  ? ADMIN_TAGS_COPY.newForm.submittingLabel
                  : ADMIN_TAGS_COPY.newForm.submitLabel}
              </Button>
            </div>
          </form>
        </Card>

        <Card as="section" padding="lg">
          <div class={styles.listHeader}>
            <h2>{ADMIN_TAGS_COPY.listHeading}</h2>
            {tagsResource.data ? (
              <span class={`rm-tabular ${styles.countText}`}>{countText}</span>
            ) : null}
          </div>

          {tagsResource.status === 'loading' && !tagsResource.data ? (
            <TagsListSkeleton />
          ) : tagsResource.status === 'error' && !tagsResource.data ? (
            <ErrorState
              title={ADMIN_TAGS_COPY.errorTitle}
              message={loadErrorMessage ?? ADMIN_TAGS_COPY.errorTitle}
              onRetry={tagsResource.reload}
            />
          ) : tags.length === 0 ? (
            <EmptyState
              heading={ADMIN_TAGS_COPY.emptyHeading}
              message={ADMIN_TAGS_COPY.emptyMessage}
            />
          ) : (
            <ul
              class={styles.list}
              aria-busy={tagsResource.status === 'loading' ? 'true' : undefined}
              aria-label={
                tagsResource.status === 'loading' ? ADMIN_TAGS_COPY.refreshingLabel : undefined
              }
            >
              {tags.map((tag) => (
                <AdminTagRow
                  key={tag.id}
                  tag={tag}
                  isEditing={editingId === tag.id}
                  editValue={editValue}
                  {...(editError ? { editError } : {})}
                  editInputRef={editInputRef}
                  renaming={renaming}
                  onEditValueChange={onEditValueChange}
                  onSubmitRename={() => {
                    void submitRename(tag).then((outcome) => {
                      if (outcome.ok) {
                        toast.success(ADMIN_TAGS_COPY.toasts.renamed);
                      }
                    });
                  }}
                  onCancelRename={cancelRename}
                  onStartRename={() => startRename(tag)}
                  onRequestDelete={() => requestDelete(tag)}
                />
              ))}
            </ul>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={deleteTarget !== null}
        title={deleteTarget ? ADMIN_TAGS_COPY.deleteDialog.title(deleteTarget.name) : ''}
        message={ADMIN_TAGS_COPY.deleteDialog.message}
        confirmLabel={ADMIN_TAGS_COPY.deleteDialog.confirmLabel}
        cancelLabel={ADMIN_TAGS_COPY.deleteDialog.cancelLabel}
        confirmVariant="danger"
        loading={deleting}
        onConfirm={() => {
          void handleConfirmDelete();
        }}
        onCancel={cancelDelete}
      />
    </div>
  );
}
