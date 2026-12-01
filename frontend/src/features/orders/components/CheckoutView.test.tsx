import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ensureHttpAuthConfigured, resetAuthCoordinationForTests } from '@/core/auth/refresh';
import { sessionState } from '@/core/auth/session';
import { clearResourceCache } from '@/core/data/useResource';
import { clearToasts } from '@/ui/Toast/toast-store';
import { CheckoutView } from './CheckoutView';

const originalLocation = window.location;

function mockLocation(pathname = '/checkout.html', search = '') {
  const replace = vi.fn();
  const assign = vi.fn();
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: {
      ...originalLocation,
      pathname,
      search,
      href: `http://localhost:5173${pathname}${search}`,
      origin: 'http://localhost:5173',
      replace,
      assign,
    },
  });
  return { replace, assign };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const SAMPLE_CART = {
  cartItems: [
    {
      variantId: 'var-1',
      productId: 'prod-1',
      productName: 'T-Shirt',
      variantLabel: 'Size: Large, Color: Black',
      imageUrl: 'https://example.com/tshirt.jpg',
      unitPrice: 350,
      quantity: 2,
      lineTotal: 700,
    },
    {
      variantId: 'var-2',
      productId: 'prod-2',
      productName: 'Brass Pen',
      variantLabel: '',
      imageUrl: null,
      unitPrice: 250,
      quantity: 1,
      lineTotal: 250,
    },
  ],
  totalPrice: 950,
};

const SAMPLE_PREVIEW = {
  address: '123 Example Street',
  items: [
    {
      productName: 'T-Shirt',
      variantLabel: 'Size: Large, Color: Black',
      imageUrl: 'https://example.com/tshirt.jpg',
      unitPrice: 350,
      quantity: 2,
      lineTotal: 700,
    },
    {
      productName: 'Brass Pen',
      variantLabel: '',
      imageUrl: null,
      unitPrice: 250,
      quantity: 1,
      lineTotal: 250,
    },
  ],
  totalPrice: 950,
};

beforeEach(() => {
  clearResourceCache();
  clearToasts();
  resetAuthCoordinationForTests();
  ensureHttpAuthConfigured();
  sessionState.value = {
    status: 'authenticated',
    accessToken: 'tok',
    expiresAt: Date.now() + 60_000,
    isAdmin: false,
    name: 'Clara',
    email: 'clara@example.com',
  };
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  clearToasts();
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: originalLocation,
  });
});

describe('CheckoutView', () => {
  it('redirects anonymous visitors to login with next=/checkout.html', () => {
    const { replace } = mockLocation('/checkout.html', '');
    sessionState.value = { status: 'anonymous' };

    render(<CheckoutView />);
    expect(replace).toHaveBeenCalledWith('/login.html?next=%2Fcheckout.html');
  });

  it('shows loading skeleton while cart loads and recovers via ErrorState retry', async () => {
    let resolveCart: ((res: Response) => void) | null = null;
    const cartPromise = new Promise<Response>((resolve) => {
      resolveCart = resolve;
    });

    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementationOnce(() => cartPromise)
      .mockResolvedValueOnce(jsonResponse(SAMPLE_CART));
    vi.stubGlobal('fetch', fetchMock);

    render(<CheckoutView />);
    expect(screen.getByLabelText('Loading checkout').getAttribute('aria-busy')).toBe('true');

    resolveCart!(new Response(JSON.stringify({ status: 500, title: 'Err' }), { status: 500 }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 1, name: 'Unable to load checkout' }),
      ).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    await waitFor(() => {
      expect(screen.getByLabelText(/Delivery address/i)).toBeTruthy();
    });
  });

  it('shows empty cart state when the cart has no items', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ cartItems: [], totalPrice: 0 }));
    vi.stubGlobal('fetch', fetchMock);

    render(<CheckoutView />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Your cart is empty' })).toBeTruthy();
    });
    expect(screen.getByRole('link', { name: 'Continue shopping' }).getAttribute('href')).toBe(
      '/index.html',
    );
  });

  it('preserves entered address when preview fails and recovers on retry', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(SAMPLE_CART))
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce(jsonResponse(SAMPLE_PREVIEW));
    vi.stubGlobal('fetch', fetchMock);

    render(<CheckoutView />);

    await waitFor(() => {
      expect(screen.getByLabelText(/Delivery address/i)).toBeTruthy();
    });

    const input = screen.getByLabelText(/Delivery address/i) as HTMLInputElement;
    fireEvent.input(input, { target: { value: '123 Example Street' } });
    fireEvent.click(screen.getByRole('button', { name: 'Preview order' }));

    await waitFor(() => {
      expect(
        screen.getByText('We could not reach the server. Check your connection and try again.'),
      ).toBeTruthy();
    });
    expect((screen.getByLabelText(/Delivery address/i) as HTMLInputElement).value).toBe(
      '123 Example Street',
    );
  });

  it('validates address with keyboard focus, previews order, invalidates preview when address is edited, and places order once', async () => {
    const onCartUpdated = vi.fn();

    let resolveCreate: ((res: Response) => void) | null = null;
    const createPromise = new Promise<Response>((resolve) => {
      resolveCreate = resolve;
    });

    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(SAMPLE_CART))
      .mockResolvedValueOnce(jsonResponse(SAMPLE_PREVIEW))
      .mockResolvedValueOnce(
        jsonResponse({
          ...SAMPLE_PREVIEW,
          address: '456 Updated Avenue',
        }),
      )
      .mockImplementationOnce(() => createPromise);

    vi.stubGlobal('fetch', fetchMock);

    render(<CheckoutView onCartUpdated={onCartUpdated} />);

    await waitFor(() => {
      expect(screen.getByLabelText(/Delivery address/i)).toBeTruthy();
    });

    // Empty address blocked client-side and focuses the input
    fireEvent.click(screen.getByRole('button', { name: 'Preview order' }));
    expect(screen.getByText('Delivery address is required.')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText(/Delivery address/i));
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Enter valid address & preview
    const input = screen.getByLabelText(/Delivery address/i) as HTMLInputElement;
    fireEvent.input(input, { target: { value: '123 Example Street' } });
    fireEvent.click(screen.getByRole('button', { name: 'Preview order' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Place order' })).toBeTruthy();
    });
    expect(screen.getByText('123 Example Street')).toBeTruthy();
    expect(screen.getByText('T-Shirt')).toBeTruthy();
    expect(screen.getByText('Size: Large, Color: Black')).toBeTruthy();
    expect(screen.getByText('$950.00')).toBeTruthy();

    // Edit address invalidates preview, focuses address input, and requires a fresh preview
    fireEvent.click(screen.getByRole('button', { name: 'Edit address' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Preview order' })).toBeTruthy();
    });
    expect(screen.queryByRole('button', { name: 'Place order' })).toBeNull();

    const updatedInput = screen.getByLabelText(/Delivery address/i) as HTMLInputElement;
    expect(updatedInput.value).toBe('123 Example Street');
    await waitFor(() => {
      expect(document.activeElement).toBe(updatedInput);
    });

    fireEvent.input(updatedInput, { target: { value: '456 Updated Avenue' } });
    fireEvent.click(screen.getByRole('button', { name: 'Preview order' }));

    await waitFor(() => {
      expect(screen.getByText('456 Updated Avenue')).toBeTruthy();
    });

    // Place order & verify double-submit prevention
    const placeBtn = screen.getByRole('button', { name: 'Place order' });
    fireEvent.click(placeBtn);
    fireEvent.click(screen.getByRole('button', { name: 'Placing order...' }));

    const orderPostCalls = fetchMock.mock.calls.filter(([url]) => String(url) === '/api/orders');
    expect(orderPostCalls).toHaveLength(1);

    resolveCreate!(jsonResponse({ orderId: 'ord-999', address: '456 Updated Avenue' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Order placed' })).toBeTruthy();
    });
    expect(screen.getByText('ord-999')).toBeTruthy();
    expect(screen.getByText('456 Updated Avenue')).toBeTruthy();
    expect(onCartUpdated).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Place order' })).toBeNull();
  });

  it('displays structured validation issues (including OutOfStock) on 409 Invalid Cart, syncs cart, and preserves preview and address', async () => {
    const onCartUpdated = vi.fn();
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(SAMPLE_CART))
      .mockResolvedValueOnce(jsonResponse(SAMPLE_PREVIEW))
      .mockResolvedValueOnce(
        jsonResponse(
          {
            status: 409,
            title: 'Invalid Cart',
            detail: 'Your cart has changed. Review the issues and try again.',
            issues: [
              {
                variantId: 'var-1',
                productName: 'T-Shirt',
                variantLabel: 'Size: Large, Color: Black',
                issueTypes: ['InsufficientStock', 'PriceChanged'],
                messages: ['Only 1 available', 'Price changed'],
                oldPrice: 350,
                newPrice: 400,
                availableQuantity: 1,
              },
              {
                variantId: 'var-2',
                productName: 'Brass Pen',
                variantLabel: '',
                issueTypes: ['Unavailable'],
                messages: ['Unavailable'],
              },
              {
                variantId: 'var-3',
                productName: 'Linen Cover',
                variantLabel: 'Color: Sage',
                issueTypes: ['OutOfStock'],
                messages: ['Out of stock'],
                availableQuantity: 0,
              },
            ],
          },
          409,
        ),
      );

    vi.stubGlobal('fetch', fetchMock);

    render(<CheckoutView onCartUpdated={onCartUpdated} />);

    await waitFor(() => {
      expect(screen.getByLabelText(/Delivery address/i)).toBeTruthy();
    });

    const input = screen.getByLabelText(/Delivery address/i) as HTMLInputElement;
    fireEvent.input(input, { target: { value: '123 Example Street' } });
    fireEvent.click(screen.getByRole('button', { name: 'Preview order' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Place order' })).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Place order' }));

    await waitFor(() => {
      expect(screen.getByText('Your order needs attention')).toBeTruthy();
    });

    const alertBanner = screen.getByRole('alert');
    expect(within(alertBanner).getByText('T-Shirt (Size: Large, Color: Black)')).toBeTruthy();
    expect(within(alertBanner).getByText('Only 1 available, but you requested 2.')).toBeTruthy();
    expect(within(alertBanner).getByText('Price changed from $350.00 to $400.00.')).toBeTruthy();
    expect(within(alertBanner).getByText('Brass Pen')).toBeTruthy();
    expect(screen.queryByText('Brass Pen ()')).toBeNull();
    expect(within(alertBanner).getByText('This item is no longer available.')).toBeTruthy();
    expect(within(alertBanner).getByText('Linen Cover (Color: Sage)')).toBeTruthy();
    expect(within(alertBanner).getByText('This item is currently out of stock.')).toBeTruthy();
    expect(
      within(alertBanner).getByRole('link', { name: 'Return to cart' }).getAttribute('href'),
    ).toBe('/cart.html');
    expect(onCartUpdated).toHaveBeenCalledTimes(1);
    // Preview and address remain intact
    expect(screen.getByText('123 Example Street')).toBeTruthy();
    expect(screen.queryByRole('heading', { level: 1, name: 'Order placed' })).toBeNull();
  });

  it('falls back calmly on malformed issues payload and non-structured placement failures without clearing preview', async () => {
    const onCartUpdated = vi.fn();
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(SAMPLE_CART))
      .mockResolvedValueOnce(jsonResponse(SAMPLE_PREVIEW))
      .mockResolvedValueOnce(
        jsonResponse(
          {
            status: 409,
            title: 'Invalid Cart',
            detail: 'Your cart has changed. Review the issues and try again.',
            issues: 'corrupted',
          },
          409,
        ),
      )
      .mockResolvedValueOnce(
        jsonResponse(
          {
            status: 409,
            title: 'Insufficient Stock',
            detail: 'Only 1 remaining in warehouse.',
          },
          409,
        ),
      );

    vi.stubGlobal('fetch', fetchMock);

    render(<CheckoutView onCartUpdated={onCartUpdated} />);

    await waitFor(() => {
      expect(screen.getByLabelText(/Delivery address/i)).toBeTruthy();
    });

    const input = screen.getByLabelText(/Delivery address/i) as HTMLInputElement;
    fireEvent.input(input, { target: { value: '123 Example Street' } });
    fireEvent.click(screen.getByRole('button', { name: 'Preview order' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Place order' })).toBeTruthy();
    });

    // Malformed issues fallback
    fireEvent.click(screen.getByRole('button', { name: 'Place order' }));

    await waitFor(() => {
      expect(
        screen.getByText('Your cart has changed. Review the issues and try again.'),
      ).toBeTruthy();
    });
    expect(screen.queryByText('Your order needs attention')).toBeNull();
    expect(onCartUpdated).toHaveBeenCalledTimes(1);

    // Non-structured 409 Insufficient Stock fallback does not call onCartUpdated
    fireEvent.click(screen.getByRole('button', { name: 'Place order' }));
    await waitFor(() => {
      expect(screen.getByText('Only 1 remaining in warehouse.')).toBeTruthy();
    });
    expect(onCartUpdated).toHaveBeenCalledTimes(1);
    expect(screen.getByText('123 Example Street')).toBeTruthy();
  });
});
