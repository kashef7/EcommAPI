import { mountPage } from '@/app/mountPage';
import { refreshCartSummary } from '@/features/cart/summary';
import { CheckoutView } from '@/features/orders';
import { SiteShell } from '@/layouts';

function CheckoutPage() {
  return (
    <SiteShell>
      <CheckoutView
        onCartUpdated={() => {
          void refreshCartSummary();
        }}
      />
    </SiteShell>
  );
}

mountPage(CheckoutPage);
