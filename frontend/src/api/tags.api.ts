import { apiRequest, apiVoidRequest } from '@/core/http/client';
import type { TagItem } from './types';

export function getTags(signal?: AbortSignal): Promise<readonly TagItem[]> {
  return apiRequest<readonly TagItem[]>('/tags', {
    method: 'GET',
    auth: 'none',
    ...(signal ? { signal } : {}),
  });
}

export function createTag(name: string): Promise<TagItem> {
  return apiRequest<TagItem>('/tags', {
    method: 'POST',
    body: { name },
    auth: 'required',
  });
}

export function renameTag(id: string, name: string): Promise<void> {
  return apiVoidRequest(`/tags/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: { name },
    auth: 'required',
  });
}

export function deleteTag(id: string): Promise<void> {
  return apiVoidRequest(`/tags/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    auth: 'required',
  });
}
