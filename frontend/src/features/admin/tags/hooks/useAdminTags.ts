import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { createTag, deleteTag, getTags, renameTag } from '@/api/tags.api';
import type { TagItem } from '@/api/types';
import { invalidateResourceCache, useMutation, useResource } from '@/core/data/useResource';
import { isApiError } from '@/core/http/api-error';
import { toUserMessage } from '@/core/http/error-messages';
import { mapFieldErrors } from '@/core/http/problem-details';
import { normalizeTagInput, validateTagName } from '../model/tag-validation';

const TAGS_CACHE_TTL_MS = 5 * 60_000;

export interface TagActionOutcome {
  readonly ok: boolean;
  readonly message?: string;
}

export function useAdminTags() {
  const tagsResource = useResource('tags', getTags, {
    ttlMs: TAGS_CACHE_TTL_MS,
    staleWhileRevalidate: true,
  });

  const [newName, setNewName] = useState('');
  const [createFieldError, setCreateFieldError] = useState<string | undefined>(undefined);
  const [createFormErrors, setCreateFormErrors] = useState<readonly string[]>([]);
  const createInputRef = useRef<HTMLInputElement | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [editError, setEditError] = useState<string | undefined>(undefined);
  const editInputRef = useRef<HTMLInputElement | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<TagItem | null>(null);
  const [conflictBanner, setConflictBanner] = useState<string | null>(null);

  const createMutation = useMutation((name: string) => createTag(name));
  const renameMutation = useMutation(
    ({ id, name }: { readonly id: string; readonly name: string }) => renameTag(id, name),
  );
  const deleteMutation = useMutation((id: string) => deleteTag(id));

  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingId]);

  const refreshTags = useCallback(() => {
    invalidateResourceCache('tags');
    tagsResource.reload();
  }, [tagsResource]);

  function onNewNameChange(nextValue: string) {
    setNewName(nextValue);
    if (createFieldError) {
      setCreateFieldError(validateTagName(nextValue));
    }
    if (createFormErrors.length > 0) {
      setCreateFormErrors([]);
    }
  }

  function onNewNameBlur() {
    if (newName.trim().length > 0 || createFieldError) {
      setCreateFieldError(validateTagName(newName));
    }
  }

  async function submitCreate(): Promise<TagActionOutcome> {
    if (createMutation.submitting) {
      return { ok: false };
    }

    const validationError = validateTagName(newName);
    if (validationError) {
      setCreateFieldError(validationError);
      setCreateFormErrors([]);
      createInputRef.current?.focus();
      return { ok: false };
    }

    setCreateFieldError(undefined);
    setCreateFormErrors([]);

    try {
      await createMutation.run(normalizeTagInput(newName));
      setNewName('');
      refreshTags();
      return { ok: true };
    } catch (err: unknown) {
      if (isApiError(err) && Object.keys(err.fieldErrors).length > 0) {
        const mapped = mapFieldErrors(err.fieldErrors, ['name']);
        if (mapped.fields['name']) {
          setCreateFieldError(mapped.fields['name']);
          createInputRef.current?.focus();
        }
        if (mapped.summary.length > 0) {
          setCreateFormErrors(mapped.summary);
        } else if (!mapped.fields['name']) {
          setCreateFormErrors([toUserMessage(err)]);
        }
        return { ok: false };
      }

      if (isApiError(err) && err.status === 409) {
        setCreateFieldError(toUserMessage(err));
        createInputRef.current?.focus();
        return { ok: false };
      }

      setCreateFormErrors([toUserMessage(err)]);
      return { ok: false };
    }
  }

  function startRename(tag: TagItem) {
    setEditingId(tag.id);
    setEditValue(tag.name);
    setEditError(undefined);
  }

  function cancelRename() {
    setEditingId(null);
    setEditValue('');
    setEditError(undefined);
  }

  function onEditValueChange(nextValue: string) {
    setEditValue(nextValue);
    if (editError) {
      setEditError(validateTagName(nextValue));
    }
  }

  async function submitRename(tag: TagItem): Promise<TagActionOutcome> {
    if (renameMutation.submitting) {
      return { ok: false };
    }

    const validationError = validateTagName(editValue);
    if (validationError) {
      setEditError(validationError);
      editInputRef.current?.focus();
      return { ok: false };
    }

    const normalized = normalizeTagInput(editValue);
    if (normalized === normalizeTagInput(tag.name)) {
      cancelRename();
      return { ok: false };
    }

    setEditError(undefined);

    try {
      await renameMutation.run({ id: tag.id, name: normalized });
      cancelRename();
      refreshTags();
      return { ok: true };
    } catch (err: unknown) {
      if (isApiError(err) && Object.keys(err.fieldErrors).length > 0) {
        const mapped = mapFieldErrors(err.fieldErrors, ['name']);
        setEditError(mapped.fields['name'] ?? mapped.summary[0] ?? toUserMessage(err));
      } else {
        setEditError(toUserMessage(err));
      }
      if (isApiError(err) && err.status === 404) {
        refreshTags();
      }
      editInputRef.current?.focus();
      return { ok: false };
    }
  }

  function requestDelete(tag: TagItem) {
    setDeleteTarget(tag);
  }

  function cancelDelete() {
    if (!deleteMutation.submitting) {
      setDeleteTarget(null);
    }
  }

  function dismissConflictBanner() {
    setConflictBanner(null);
  }

  async function confirmDelete(): Promise<TagActionOutcome> {
    if (!deleteTarget || deleteMutation.submitting) {
      return { ok: false };
    }

    const targetId = deleteTarget.id;
    setConflictBanner(null);

    try {
      await deleteMutation.run(targetId);
      setDeleteTarget(null);
      if (editingId === targetId) {
        cancelRename();
      }
      refreshTags();
      return { ok: true };
    } catch (err: unknown) {
      setDeleteTarget(null);
      const message = toUserMessage(err);
      if (isApiError(err) && err.status === 409) {
        setConflictBanner(message);
      } else if (isApiError(err) && err.status === 404) {
        refreshTags();
      }
      return { ok: false, message };
    }
  }

  return {
    tagsResource,
    loadErrorMessage: tagsResource.status === 'error' ? toUserMessage(tagsResource.error) : null,
    newName,
    createFieldError,
    createFormErrors,
    createInputRef,
    creating: createMutation.submitting,
    onNewNameChange,
    onNewNameBlur,
    submitCreate,
    editingId,
    editValue,
    editError,
    editInputRef,
    renaming: renameMutation.submitting,
    startRename,
    cancelRename,
    onEditValueChange,
    submitRename,
    deleteTarget,
    deleting: deleteMutation.submitting,
    conflictBanner,
    dismissConflictBanner,
    requestDelete,
    cancelDelete,
    confirmDelete,
  };
}
