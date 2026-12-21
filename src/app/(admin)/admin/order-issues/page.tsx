import { AdminPage } from "@/components/admin/AdminShell";
import { OrderIssues } from "@/components/admin/orders/OrderIssues";
import { adminCopy } from "@/lib/admin/locale";

export async function generateMetadata() {
  return { title: (await adminCopy()).admin.issues.metaTitle };
}

export default async function IssuesPage() {
  const t = (await adminCopy()).admin.issues;
  return <AdminPage title={t.title} subtitle={t.subtitle}>
    <OrderIssues now={Date.now()} />
  </AdminPage>;
}
