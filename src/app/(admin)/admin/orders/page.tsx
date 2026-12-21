import { OrdersBrowser } from "@/components/admin/orders/OrdersBrowser";
import { currentStaff } from "@/lib/admin/authorize";
import { can } from "@/lib/admin/permissions";
import { adminCopy } from "@/lib/admin/locale";

export async function generateMetadata() {
  return { title: (await adminCopy()).admin.orders.title };
}

export default async function AdminOrdersPage() {
  const staff = await currentStaff();
  return <OrdersBrowser now={Date.now()} mayAdvance={!!staff && can(staff.role, "orders.advance")} />;
}
