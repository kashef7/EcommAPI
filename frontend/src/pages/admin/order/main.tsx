import { mountPage } from '@/app/mountPage';
import { AdminOrderDetailView } from '@/features/admin/order-detail';
import { AdminShell } from '@/layouts';

function AdminOrderDetailPage() {
  return (
    <AdminShell activeSection="orders">
      <AdminOrderDetailView />
    </AdminShell>
  );
}

mountPage(AdminOrderDetailPage);
