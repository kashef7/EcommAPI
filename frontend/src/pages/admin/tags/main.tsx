import { mountPage } from '@/app/mountPage';
import { AdminTagsView } from '@/features/admin/tags';
import { AdminShell } from '@/layouts';

function AdminTagsPage() {
  return (
    <AdminShell activeSection="tags">
      <AdminTagsView />
    </AdminShell>
  );
}

mountPage(AdminTagsPage);
