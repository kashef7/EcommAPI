import { mountPage } from '@/app/mountPage';
import { MyOrdersView } from '@/features/orders/orders-list';
import { SiteShell } from '@/layouts';

function MyOrdersPage() {
  return (
    <SiteShell activeNav="orders">
      <MyOrdersView />
    </SiteShell>
  );
}

mountPage(MyOrdersPage);
