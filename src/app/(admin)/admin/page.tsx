import { redirect } from "next/navigation";
import { currentStaff } from "@/lib/admin/authorize";
import { can } from "@/lib/admin/permissions";
import { getAnalyticsOverview } from "@/lib/admin/analytics";
import { getDashboardSummary, getDashboardTimeseries } from "@/lib/admin/dashboard";
import { parseOverviewRange, type OverviewParams } from "@/lib/admin/dashboard-range";
import { previousQuery } from "@/lib/admin/dashboard-trend";
import { adminCopy, adminLocale } from "@/lib/admin/locale";
import { AdminOverview } from "@/components/admin/AdminOverview";

export async function generateMetadata() {
  return { title: (await adminCopy()).journey.overview };
}

export default async function AdminHomePage({ searchParams }: { searchParams: Promise<OverviewParams> }) {
  const [staff, params, locale] = await Promise.all([currentStaff(), searchParams, adminLocale()]);
  if (!staff || !can(staff.role, "orders.view")) redirect("/admin/sign-in");
  const now = new Date();
  const range = parseOverviewRange(params, now);
  const summary = getDashboardSummary(range.query);
  const trends = {
    days: getDashboardTimeseries(range.query),
    previous: range.compare ? getDashboardTimeseries(previousQuery(range)) : null,
  };
  return <AdminOverview name={staff.name} role={staff.role} locale={locale}
    traffic={getAnalyticsOverview(range.query)} now={now} range={range} summary={summary} trends={trends}/>;
}
