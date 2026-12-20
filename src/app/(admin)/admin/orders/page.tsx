import { OrdersBrowser } from "@/components/admin/orders/OrdersBrowser";
import { currentStaff } from "@/lib/admin/authorize";
import { can } from "@/lib/admin/permissions";
import { getAdminOrders } from "@/lib/admin/orders";
import { adminCopy } from "@/lib/admin/locale";

export async function generateMetadata() {
  return { title: (await adminCopy()).admin.orders.title };
}

export default async function AdminOrdersPage() {
  const [orders, staff] = await Promise.all([getAdminOrders(), currentStaff()]);
  return <OrdersBrowser orders={orders} now={Date.now()} mayAdvance={!!staff && can(staff.role, "orders.advance")} />;
}
