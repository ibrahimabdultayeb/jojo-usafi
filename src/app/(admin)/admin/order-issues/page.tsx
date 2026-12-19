import { AdminPage } from "@/components/admin/AdminShell";
import { OrderIssues } from "@/components/admin/orders/OrderIssues";

export const metadata = { title: "Order issues" };

export default function IssuesPage() {
  return <AdminPage title="Order issues" subtitle="Open customer reports, oldest first. Resolve a report once you have handled it.">
    <OrderIssues />
  </AdminPage>;
}
