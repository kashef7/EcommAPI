import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ensureHttpAuthConfigured, resetAuthCoordinationForTests } from '@/core/auth/refresh';
import { sessionState } from '@/core/auth/session';
import { clearResourceCache } from '@/core/data/useResource';
import { clearToasts, toastsSignal } from '@/ui/Toast/toast-store';
import { ToastHost } from '@/ui/Toast/ToastHost';
import { AdminTagsView } from './AdminTagsView';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const SAMPLE_TAGS = [
  { id: 'tag-1', name: 'linen', createdAt: '' },
  { id: 'tag-2', name: 'brass', createdAt: '' },
];

beforeEach(() => {
  clearResourceCache();
  clearToasts();
  resetAuthCoordinationForTests();
  ensureHttpAuthConfigured();
  sessionState.value = {
    status: 'authenticated',
    accessToken: 'admin-tok',
    expiresAt: Date.now() + 60_000,
    isAdmin: true,
    name: 'Admin',
    email: 'admin@example.com',
  };
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  clearToasts();
});

describe('AdminTagsView', () => {
  it('loads tags, creates a normalized tag, and supports inline rename via Enter and Escape', async () => {
    const afterCreate = [...SAMPLE_TAGS, { id: 'tag-3', name: 'oak', createdAt: '' }];
    const afterRename = [
      { id: 'tag-1', name: 'organic-linen', createdAt: '' },
      SAMPLE_TAGS[1],
      afterCreate[2],
    ];

    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(SAMPLE_TAGS))
      .mockResolvedValueOnce(jsonResponse({ id: 'tag-3', name: 'oak', createdAt: '' }, 201))
      .mockResolvedValueOnce(jsonResponse(afterCreate))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(jsonResponse(afterRename));
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminTagsView />);

    await waitFor(() => {
      expect(screen.getByText('linen')).toBeTruthy();
    });

    const input = screen.getByLabelText(/Tag name/i) as HTMLInputElement;
    fireEvent.input(input, { target: { value: '  Oak  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add tag' }));

    await waitFor(() => {
      expect(screen.getByText('oak')).toBeTruthy();
    });
    expect(fetchMock.mock.calls[1]?.[1]?.body).toBe(JSON.stringify({ name: 'oak' }));
    expect(toastsSignal.value.some((t) => t.message === 'Tag created.')).toBe(true);

    // Inline rename: Escape cancels without calling PATCH
    fireEvent.click(screen.getByRole('button', { name: 'Rename linen' }));
    const editInput = screen.getByLabelText(/Rename tag/i) as HTMLInputElement;
    fireEvent.input(editInput, { target: { value: 'temp' } });
    fireEvent.keyDown(editInput, { key: 'Escape' });
    expect(screen.queryByLabelText(/Rename tag/i)).toBeNull();

    // Inline rename: submit saves
    fireEvent.click(screen.getByRole('button', { name: 'Rename linen' }));
    const editInput2 = screen.getByLabelText(/Rename tag/i) as HTMLInputElement;
    fireEvent.input(editInput2, { target: { value: 'Organic-Linen' } });
    fireEvent.submit(editInput2.closest('form')!);

    await waitFor(() => {
      expect(screen.getByText('organic-linen')).toBeTruthy();
    });
    expect(fetchMock.mock.calls[3]?.[1]?.body).toBe(JSON.stringify({ name: 'organic-linen' }));
    expect(toastsSignal.value.some((t) => t.message === 'Tag renamed.')).toBe(true);
  });

  it('surfaces 409 Tag Already Exists inline when creating a duplicate tag', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(SAMPLE_TAGS))
      .mockResolvedValueOnce(
        jsonResponse(
          {
            status: 409,
            title: 'Tag Already Exists',
            detail: "Tag 'linen' already exists.",
          },
          409,
        ),
      );
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminTagsView />);

    await waitFor(() => {
      expect(screen.getByText('linen')).toBeTruthy();
    });

    const input = screen.getByLabelText(/Tag name/i) as HTMLInputElement;
    fireEvent.input(input, { target: { value: 'linen' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add tag' }));

    await waitFor(() => {
      expect(screen.getByText("Tag 'linen' already exists.")).toBeTruthy();
    });
  });

  it('surfaces 409 Tag In Use in both a banner and a toast on delete', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(SAMPLE_TAGS))
      .mockResolvedValueOnce(
        jsonResponse(
          {
            status: 409,
            title: 'Tag In Use',
            detail: 'Tag tag-1 cannot be deleted because it is still used by products.',
          },
          409,
        ),
      );
    vi.stubGlobal('fetch', fetchMock);

    render(
      <>
        <AdminTagsView />
        <ToastHost />
      </>,
    );

    await waitFor(() => {
      expect(screen.getByText('linen')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Delete linen' }));
    const cancelBtn = screen.getByRole('button', { name: 'Cancel' });
    expect(document.activeElement).toBe(cancelBtn);

    fireEvent.click(screen.getByRole('button', { name: 'Delete tag' }));

    await waitFor(() => {
      const matches = screen.getAllByText(
        'This tag is still used by products. Remove it from those products first.',
      );
      expect(matches.length).toBeGreaterThanOrEqual(2);
    });
  });

  it('shows 403 permission error when non-admin mutation is rejected', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(SAMPLE_TAGS))
      .mockResolvedValueOnce(new Response(null, { status: 403 }));
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminTagsView />);

    await waitFor(() => {
      expect(screen.getByText('linen')).toBeTruthy();
    });

    const input = screen.getByLabelText(/Tag name/i) as HTMLInputElement;
    fireEvent.input(input, { target: { value: 'velvet' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add tag' }));

    await waitFor(() => {
      expect(screen.getByText('You do not have permission to do that.')).toBeTruthy();
    });
  });
});
