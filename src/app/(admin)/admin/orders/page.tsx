import { AdminPage } from "@/components/admin/AdminShell";
import { OrdersBrowser } from "@/components/admin/orders/OrdersBrowser";
import { getAdminOrders } from "@/lib/admin/orders";
import { adminCopy } from "@/lib/admin/locale";
import { fill } from "@/lib/i18n";

export async function generateMetadata() {
  return { title: (await adminCopy()).admin.orders.title };
}

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const stage = Array.isArray(params.stage) ? params.stage[0] : params.stage;
  const [orders, t] = await Promise.all([getAdminOrders(), adminCopy()]);

  return (
    <AdminPage title={t.admin.orders.title} subtitle={fill(t.admin.orders.subtitle, { count: orders.length })}>
      <OrdersBrowser key={stage ?? "all"} orders={orders} initialStage={stage} />
    </AdminPage>
  );
}
