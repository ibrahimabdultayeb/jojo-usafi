import { AdminPage } from "@/components/admin/AdminShell";
import { AdminState } from "@/components/admin/AdminState";
import { RegularCustomers } from "@/components/admin/regular-customers/RegularCustomers";
import { currentStaff } from "@/lib/admin/authorize";
import { adminCopy, adminLocale } from "@/lib/admin/locale";
import { can } from "@/lib/admin/permissions";
import { getDictionary } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: (await adminCopy()).adminRhythm.title };
}

// Owner and Manager only (S8 decision D5), checked here, by the records endpoint
// and inside jojo_customer_rhythm(). Only the requested page leaves the database.
export default async function RegularCustomersPage() {
  const [staff, locale] = await Promise.all([currentStaff(), adminLocale()]);
  const dict = getDictionary(locale);
  const reports = dict.admin.reports;
  const t = dict.adminRhythm;
  if (!staff || !can(staff.role, "analytics.view")) {
    return <AdminPage title={t.title} back={{ href: "/admin/more", label: dict.admin.common.more }}>
      <AdminState icon="lock" title={reports.notYoursTitle} body={reports.notYoursBody}/>
    </AdminPage>;
  }
  return <AdminPage title={t.title} back={{ href: "/admin/more/analytics", label: reports.title }}>
    <RegularCustomers locale={locale}/>
  </AdminPage>;
}
