import { redirect } from "next/navigation";
import { ActivityLog } from "@/components/admin/activity/ActivityLog";
import { AdminPage } from "@/components/admin/AdminShell";
import { currentStaff } from "@/lib/admin/authorize";
import { can } from "@/lib/admin/permissions";
import { adminLocale } from "@/lib/admin/locale";
import { getDictionary } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: getDictionary(await adminLocale()).admin.activity.title };
}

// One page at a time from jojo_activity_page. Stock and audit records stay
// Owner and Manager only, as before.
export default async function ActivityPage() {
  const [staff, locale] = await Promise.all([currentStaff(), adminLocale()]);
  if (!staff) redirect("/admin/sign-in");
  const t = getDictionary(locale).admin.activity;
  return <AdminPage title={t.title} subtitle={t.subtitle}>
    <ActivityLog catalogue={can(staff.role, "products.view")}/>
  </AdminPage>;
}
