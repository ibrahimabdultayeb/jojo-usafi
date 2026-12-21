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
  // Widen the existing daily read for the ruler. Anchor older custom ranges to
  // their own calendar so a short historical selection never loads years of data.
  const lastMonth = parseOverviewRange({ range: "last-month" }, now);
  const today = parseOverviewRange({ range: "today" }, now);
  const historic = range.end < lastMonth.start;
  const expanded = historic
    ? parseOverviewRange({ from: new Date(Date.parse(range.start) - 14 * 86400000).toISOString().slice(0, 10),
        to: new Date(Date.parse(range.end) + 14 * 86400000).toISOString().slice(0, 10) }, now)
    : parseOverviewRange({ from: range.start < lastMonth.start ? range.start : lastMonth.start,
        to: range.end > today.end ? range.end : today.end }, now);
  const historyRange = expanded.invalid ? range : expanded;
  const history = getDashboardTimeseries(historyRange.query);
  const trends = {
    history, historyRange,
    days: history.then(rows => rows?.filter(row => row.day >= range.start && row.day <= range.end) ?? null),
    previous: range.compare ? getDashboardTimeseries(previousQuery(range)) : null,
  };
  return <AdminOverview staffId={staff.adminId} name={staff.name} role={staff.role} locale={locale}
    traffic={getAnalyticsOverview(range.query)} now={now} range={range} summary={summary} trends={trends}/>;
}
