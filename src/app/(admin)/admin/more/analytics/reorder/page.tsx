import { redirect } from "next/navigation";
import { AdminPage } from "@/components/admin/AdminShell";
import { AdminState } from "@/components/admin/AdminState";
import { ReorderList } from "@/components/admin/reorder/ReorderList";
import { currentStaff } from "@/lib/admin/authorize";
import { adminCopy, adminLocale } from "@/lib/admin/locale";
import { can } from "@/lib/admin/permissions";
import { getStockForecast } from "@/lib/admin/stock-forecast";
import { getDictionary } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: (await adminCopy()).admin.more.items.reorder.label };
}

export default async function ReorderPage() {
  const [staff, locale] = await Promise.all([currentStaff(), adminLocale()]);
  if (!staff || !can(staff.role, "orders.view")) redirect("/admin/sign-in");
  const t = getDictionary(locale);
  const back = can(staff.role, "analytics.view")
    ? { href: "/admin/more/analytics", label: t.admin.reports.title }
    : { href: "/admin/more", label: t.admin.common.more };
  const data = await getStockForecast(staff.role);
  return <AdminPage title={t.admin.more.items.reorder.label} back={back}>
    {data ? <ReorderList data={data} locale={locale} manage={can(staff.role, "products.editStock")}/> :
      <AdminState tone="error" icon="error" title={t.adminOverview.error} body={t.adminReorder.error}
        action={<a className="admin-link-button" href="?">{t.adminOverview.retry}</a>}/>}
  </AdminPage>;
}
