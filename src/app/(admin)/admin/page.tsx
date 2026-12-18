import { redirect } from "next/navigation";
import { currentStaff } from "@/lib/admin/authorize";
import { can } from "@/lib/admin/permissions";
import { getDashboardCompletions, getDashboardSummary, getDashboardTimeseries } from "@/lib/admin/dashboard";
import { parseOverviewRange, type OverviewParams } from "@/lib/admin/dashboard-range";
import { previousQuery } from "@/lib/admin/dashboard-trend";
import { AdminOverview } from "@/components/admin/AdminOverview";

export const metadata = { title: "Overview" };

export default async function AdminHomePage({ searchParams }: { searchParams: Promise<OverviewParams> }) {
  const [staff, params] = await Promise.all([currentStaff(), searchParams]);
  if (!staff || !can(staff.role, "orders.view")) redirect("/admin/sign-in");
  const now = new Date();
  const range = parseOverviewRange(params, now);
  const summary = getDashboardSummary(range.query);
  const trends = {
    days: getDashboardTimeseries(range.query),
    previous: range.compare ? getDashboardTimeseries(previousQuery(range)) : null,
    completions: can(staff.role, "analytics.view") ? getDashboardCompletions(range.query) : Promise.resolve(null),
  };
  return <AdminOverview name={staff.name} role={staff.role} locale={params.lang === "sw" ? "sw" : "en"}
    now={now} range={range} summary={summary} trends={trends}/>;
}
