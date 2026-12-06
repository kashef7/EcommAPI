import { mountPage } from '@/app/mountPage';
import { OrderDetailView } from '@/features/orders/order-detail';
import { SiteShell } from '@/layouts';

function OrderDetailPage() {
  return (
    <SiteShell activeNav="orders">
      <OrderDetailView />
    </SiteShell>
  );
}

mountPage(OrderDetailPage);
