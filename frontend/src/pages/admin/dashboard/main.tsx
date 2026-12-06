import { mountPage } from '@/app/mountPage';
import { AdminDashboardView } from '@/features/admin/dashboard';
import { AdminShell } from '@/layouts';

function AdminDashboardPage() {
  return (
    <AdminShell activeSection="dashboard">
      <AdminDashboardView />
    </AdminShell>
  );
}

mountPage(AdminDashboardPage);
