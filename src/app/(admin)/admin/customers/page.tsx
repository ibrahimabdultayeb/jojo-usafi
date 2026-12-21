import { redirect } from "next/navigation";
import { AdminPage } from "@/components/admin/AdminShell";
import { CustomersBrowser } from "@/components/admin/customers/CustomersBrowser";
import { currentStaff } from "@/lib/admin/authorize";
import { adminLocale } from "@/lib/admin/locale";
import { can } from "@/lib/admin/permissions";
import { getDictionary } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: getDictionary(await adminLocale()).admin.customers.title };
}

// Only the requested page is read, by /admin/customers/records through the caller's
// own session. Money and the Board stay Owner and Manager only, there and here.
export default async function AdminCustomersPage() {
  const [staff, locale] = await Promise.all([currentStaff(), adminLocale()]);
  if (!staff || !can(staff.role, "customers.view")) redirect("/admin/sign-in");
  const t = getDictionary(locale).admin.customers;
  return (
    <AdminPage title={t.title} subtitle={t.subtitle}>
      <CustomersBrowser finance={can(staff.role, "analytics.view")}/>
    </AdminPage>
  );
}
