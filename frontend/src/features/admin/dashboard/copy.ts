export const DASHBOARD_COPY = {
  eyebrow: 'Analytics',
  title: 'Order dashboard',
  subtitle:
    'Track order volume across fulfillment statuses, categories, and tags over a UTC date range.',
  range: {
    presetsLabel: 'Date range presets',
    last7: 'Last 7 days',
    last30: 'Last 30 days',
    allTime: 'All time',
    custom: 'Custom range',
    fromLabel: 'From (UTC)',
    toLabel: 'To (UTC)',
    invalidRangeTitle: 'Invalid date range',
    showingAllTime: 'Showing all recorded orders.',
    showingRange: (from: string, to: string) =>
      from && to
        ? `Showing UTC range ${from} to ${to}.`
        : from
          ? `Showing orders from ${from} UTC onward.`
          : `Showing orders through ${to} UTC.`,
  },
  orderStatuses: {
    PendingPayment: 'Pending payment',
    Confirmed: 'Confirmed',
    InProgress: 'In progress',
    Delivered: 'Delivered',
    Cancelled: 'Cancelled',
  },
  loadingLabel: 'Loading dashboard metrics',
  loadErrorTitle: 'Could not load dashboard metrics',
  retryButton: 'Try again',
  summary: {
    totalOrdersLabel: 'Total orders',
    ordersLinkLabel: 'View orders list',
  },
  sections: {
    byStatusTitle: 'Orders by status',
    byCategoryTitle: 'Orders by category',
    byTagTitle: 'Orders by tag',
    multiMatchNote:
      'Percentages show the share of orders containing each category or tag. Because a single order can include items from multiple categories or tags, category and tag percentages can exceed 100% in total.',
    orderCount: (count: number) => (count === 1 ? '1 order' : `${count} orders`),
    emptyCategories: 'No category orders found in this date range.',
    emptyTags: 'No tagged orders found in this date range.',
  },
} as const;
