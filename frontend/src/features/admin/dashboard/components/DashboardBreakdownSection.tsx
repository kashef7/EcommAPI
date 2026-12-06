import {
  ALL_ORDER_STATUSES,
  getOrderStatusTone,
  type OrderStatusValue,
  type StatusTone,
} from '@/core/format/order-status';
import { routes } from '@/core/navigation/routes';
import { Badge } from '@/ui/Badge/Badge';
import { Banner } from '@/ui/Banner/Banner';
import { buttonClassNames } from '@/ui/Button/Button';
import { Card } from '@/ui/Card/Card';
import { DASHBOARD_COPY } from '../copy';
import { clampBarPercentage, formatPercentage } from '../model/dashboard-range';
import styles from './AdminDashboardView.module.css';

export interface DashboardStatsViewModel {
  readonly totalOrders: number;
  readonly byStatus: readonly {
    readonly status: OrderStatusValue;
    readonly count: number;
    readonly percentage: number;
  }[];
  readonly byCategory: readonly {
    readonly categoryId: string;
    readonly name: string;
    readonly orderCount: number;
    readonly percentage: number;
  }[];
  readonly byTag: readonly {
    readonly tagId: string;
    readonly name: string;
    readonly orderCount: number;
    readonly percentage: number;
  }[];
}

function getToneClass(tone: StatusTone): string {
  switch (tone) {
    case 'success':
      return styles['fill-success'] ?? '';
    case 'warning':
      return styles['fill-warning'] ?? '';
    case 'danger':
      return styles['fill-danger'] ?? '';
    default:
      return styles['fill-neutral'] ?? '';
  }
}

export interface DashboardBreakdownSectionProps {
  readonly stats: DashboardStatsViewModel;
}

export function DashboardBreakdownSection({ stats }: DashboardBreakdownSectionProps) {
  const statusMap = new Map(stats.byStatus.map((item) => [item.status, item]));

  return (
    <>
      <Card as="section" padding="lg">
        <div class={styles.kpiCard}>
          <div class={styles.kpiMetric}>
            <span class={styles.kpiLabel}>{DASHBOARD_COPY.summary.totalOrdersLabel}</span>
            <span class={`rm-tabular ${styles.kpiValue}`}>{stats.totalOrders}</span>
          </div>
          <a
            href={routes.adminOrders()}
            class={`${buttonClassNames({ variant: 'secondary' })} ${styles.linkButton}`}
          >
            {DASHBOARD_COPY.summary.ordersLinkLabel}
          </a>
        </div>
      </Card>

      <Card as="section" padding="lg">
        <h2 class={styles.sectionTitle}>{DASHBOARD_COPY.sections.byStatusTitle}</h2>
        <ul class={styles.statusList}>
          {ALL_ORDER_STATUSES.map((statusKey) => {
            const stat = statusMap.get(statusKey) ?? { status: statusKey, count: 0, percentage: 0 };
            const tone = getOrderStatusTone(stat.status);
            return (
              <li key={stat.status} class={styles.metricRow}>
                <div class={styles.metricHeader}>
                  <Badge variant={tone}>{DASHBOARD_COPY.orderStatuses[stat.status]}</Badge>
                  <div class={`rm-tabular ${styles.metricNumbers}`}>
                    <span>{DASHBOARD_COPY.sections.orderCount(stat.count)}</span>
                    <span class={styles.metricPct}>{formatPercentage(stat.percentage)}</span>
                  </div>
                </div>
                <div class={styles.barTrack} aria-hidden="true">
                  <div
                    class={`${styles.barFill} ${getToneClass(tone)}`}
                    style={{ width: `${clampBarPercentage(stat.percentage)}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </Card>

      <Banner variant="info">{DASHBOARD_COPY.sections.multiMatchNote}</Banner>

      <div class={styles.breakdownGrid}>
        <Card as="section" padding="lg">
          <h2 class={styles.sectionTitle}>{DASHBOARD_COPY.sections.byCategoryTitle}</h2>
          {stats.byCategory.length === 0 ? (
            <p class={styles.emptyNote}>{DASHBOARD_COPY.sections.emptyCategories}</p>
          ) : (
            <ul class={styles.barList}>
              {stats.byCategory.map((category) => (
                <li key={category.categoryId} class={styles.metricRow}>
                  <div class={styles.metricHeader}>
                    <span class={styles.metricLabel}>{category.name}</span>
                    <div class={`rm-tabular ${styles.metricNumbers}`}>
                      <span>{DASHBOARD_COPY.sections.orderCount(category.orderCount)}</span>
                      <span class={styles.metricPct}>{formatPercentage(category.percentage)}</span>
                    </div>
                  </div>
                  <div class={styles.barTrack} aria-hidden="true">
                    <div
                      class={styles.barFill}
                      style={{ width: `${clampBarPercentage(category.percentage)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card as="section" padding="lg">
          <h2 class={styles.sectionTitle}>{DASHBOARD_COPY.sections.byTagTitle}</h2>
          {stats.byTag.length === 0 ? (
            <p class={styles.emptyNote}>{DASHBOARD_COPY.sections.emptyTags}</p>
          ) : (
            <ul class={styles.barList}>
              {stats.byTag.map((tag) => (
                <li key={tag.tagId} class={styles.metricRow}>
                  <div class={styles.metricHeader}>
                    <span class={styles.metricLabel}>{tag.name}</span>
                    <div class={`rm-tabular ${styles.metricNumbers}`}>
                      <span>{DASHBOARD_COPY.sections.orderCount(tag.orderCount)}</span>
                      <span class={styles.metricPct}>{formatPercentage(tag.percentage)}</span>
                    </div>
                  </div>
                  <div class={styles.barTrack} aria-hidden="true">
                    <div
                      class={styles.barFill}
                      style={{ width: `${clampBarPercentage(tag.percentage)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
