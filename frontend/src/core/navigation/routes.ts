export const routes = {
  home(query?: URLSearchParams): string {
    const qs = query?.toString();
    return qs ? `/index.html?${qs}` : '/index.html';
  },
  product(id: string): string {
    return `/product.html?id=${encodeURIComponent(id)}`;
  },
  cart(): string {
    return '/cart.html';
  },
  checkout(): string {
    return '/checkout.html';
  },
  orders(page?: number): string {
    return page && page > 1 ? `/orders.html?page=${page}` : '/orders.html';
  },
  orderDetail(id: string, confirming = false): string {
    const base = `/order.html?id=${encodeURIComponent(id)}`;
    return confirming ? `${base}&confirming=1` : base;
  },
  login(next?: string): string {
    return next ? `/login.html?next=${encodeURIComponent(next)}` : '/login.html';
  },
  signup(next?: string): string {
    return next ? `/signup.html?next=${encodeURIComponent(next)}` : '/signup.html';
  },
  profile(): string {
    return '/profile.html';
  },
  adminDashboard(): string {
    return '/admin/dashboard.html';
  },
  adminProducts(): string {
    return '/admin/index.html';
  },
  adminProductEditor(id?: string): string {
    return id ? `/admin/product.html?id=${encodeURIComponent(id)}` : '/admin/product.html';
  },
  adminCategories(): string {
    return '/admin/categories.html';
  },
  adminTags(): string {
    return '/admin/tags.html';
  },
  adminOrders(): string {
    return '/admin/orders.html';
  },
  adminOrderDetail(id: string): string {
    return `/admin/order.html?id=${encodeURIComponent(id)}`;
  },
} as const;

export function getCurrentRelativeUrl(): string {
  if (typeof window === 'undefined') {
    return '/index.html';
  }
  return `${window.location.pathname}${window.location.search}`;
}
