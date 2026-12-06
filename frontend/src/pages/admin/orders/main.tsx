import { mountPage } from '@/app/mountPage';
import { AdminOrdersView } from '@/features/admin/orders';
import { AdminShell } from '@/layouts';

function AdminOrdersPage() {
  return (
    <AdminShell activeSection="orders">
      <AdminOrdersView />
    </AdminShell>
  );
}

mountPage(AdminOrdersPage);
