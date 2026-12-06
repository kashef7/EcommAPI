import type { Ref } from 'preact';
import { LIMITS } from '@/core/validation/validators';
import { Button } from '@/ui/Button/Button';
import { IconButton } from '@/ui/Button/IconButton';
import { FormField } from '@/ui/Form/FormField';
import { Input } from '@/ui/Form/Input';
import { Icon } from '@/ui/Icon/Icon';
import { Check, Pencil, Trash2, X } from '@/ui/Icon/icons';
import { ADMIN_TAGS_COPY } from '../copy';
import styles from './AdminTagsView.module.css';

export interface AdminTagRowItem {
  readonly id: string;
  readonly name: string;
}

export interface AdminTagRowProps {
  readonly tag: AdminTagRowItem;
  readonly isEditing: boolean;
  readonly editValue: string;
  readonly editError?: string;
  readonly editInputRef: Ref<HTMLInputElement>;
  readonly renaming: boolean;
  readonly onEditValueChange: (value: string) => void;
  readonly onSubmitRename: () => void;
  readonly onCancelRename: () => void;
  readonly onStartRename: () => void;
  readonly onRequestDelete: () => void;
}

export function AdminTagRow({
  tag,
  isEditing,
  editValue,
  editError,
  editInputRef,
  renaming,
  onEditValueChange,
  onSubmitRename,
  onCancelRename,
  onStartRename,
  onRequestDelete,
}: AdminTagRowProps) {
  return (
    <li class={styles.row}>
      {isEditing ? (
        <form
          class={styles.editForm}
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            onSubmitRename();
          }}
        >
          <FormField
            label={ADMIN_TAGS_COPY.row.editFieldLabel}
            {...(editError ? { error: editError } : {})}
            required
          >
            <Input
              type="text"
              name="editTagName"
              maxLength={LIMITS.tagNameMax}
              value={editValue}
              inputRef={editInputRef}
              disabled={renaming}
              onInput={(event) => onEditValueChange(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.preventDefault();
                  onCancelRename();
                }
              }}
            />
          </FormField>
          <div class={styles.editActions}>
            <Button
              type="submit"
              variant="primary"
              loading={renaming}
              leadingIcon={<Icon icon={Check} size={16} />}
            >
              {renaming ? ADMIN_TAGS_COPY.row.savingLabel : ADMIN_TAGS_COPY.row.saveLabel}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={renaming}
              leadingIcon={<Icon icon={X} size={16} />}
              onClick={onCancelRename}
            >
              {ADMIN_TAGS_COPY.row.cancelLabel}
            </Button>
          </div>
        </form>
      ) : (
        <>
          <span class={styles.nameText}>{tag.name}</span>
          <div class={styles.rowActions}>
            <IconButton
              label={ADMIN_TAGS_COPY.row.renameAria(tag.name)}
              variant="quiet"
              onClick={onStartRename}
            >
              <Icon icon={Pencil} size={16} />
            </IconButton>
            <IconButton
              label={ADMIN_TAGS_COPY.row.deleteAria(tag.name)}
              variant="danger"
              onClick={onRequestDelete}
            >
              <Icon icon={Trash2} size={16} />
            </IconButton>
          </div>
        </>
      )}
    </li>
  );
}
