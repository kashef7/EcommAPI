import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ensureHttpAuthConfigured, resetAuthCoordinationForTests } from '@/core/auth/refresh';
import { clearAuthSession, setAuthenticatedSession } from '@/core/auth/session';
import { createTag, deleteTag, getTags, renameTag } from './tags.api';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('tags.api', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
    clearAuthSession();
    resetAuthCoordinationForTests();
    ensureHttpAuthConfigured();
    setAuthenticatedSession({
      accessToken: 'admin-token',
      accessExpiresIn: 900,
      name: 'Ada',
      email: 'ada@example.com',
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('calls public getTags and admin create/rename/delete endpoints', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse([{ id: 't1', name: 'linen', createdAt: '' }]))
      .mockResolvedValueOnce(jsonResponse({ id: 't2', name: 'brass', createdAt: '' }, 201))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);

    const list = await getTags();
    expect(list).toHaveLength(1);
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe('/api/tags');

    const created = await createTag('brass');
    expect(created.name).toBe('brass');
    expect(fetchMock.mock.calls[1]?.[1]?.method).toBe('POST');
    expect(fetchMock.mock.calls[1]?.[1]?.body).toBe(JSON.stringify({ name: 'brass' }));

    await renameTag('t2', 'solid-brass');
    expect(String(fetchMock.mock.calls[2]?.[0])).toBe('/api/tags/t2');
    expect(fetchMock.mock.calls[2]?.[1]?.method).toBe('PATCH');
    expect(fetchMock.mock.calls[2]?.[1]?.body).toBe(JSON.stringify({ name: 'solid-brass' }));

    await deleteTag('t2');
    expect(String(fetchMock.mock.calls[3]?.[0])).toBe('/api/tags/t2');
    expect(fetchMock.mock.calls[3]?.[1]?.method).toBe('DELETE');
  });
});
