import { OrderSpeed } from "@/components/admin/progress/speed/OrderSpeed";
import { getOrderSpeed } from "@/lib/admin/order-speed-reader";
import { Goals } from "@/components/admin/progress/goals/Goals";
import { redirect } from "next/navigation";
import { ProgressScorecard, ProgressUnavailable } from "@/components/admin/progress/ProgressScorecard";
import { buildScorecard, PROGRESS_PATH } from "@/components/admin/progress/scorecard-model";
import { buildChanges } from "@/components/admin/progress/changes-model";
import { WhatChanged } from "@/components/admin/progress/WhatChanged";
import { RecordsStreaks } from "@/components/admin/progress/RecordsStreaks";
import { buildRecords, countedWeeks, recordSpan, RECORD_WEEKS, type Records } from "@/components/admin/progress/records-model";
import { ServiceSection } from "@/components/admin/progress/ServiceSection";
import { buildService } from "@/components/admin/progress/service-model";
import { getDeliveryWeeks } from "@/lib/admin/delivery-performance";
import { getWeekChanges } from "@/lib/admin/progress-changes";
import { currentStaff } from "@/lib/admin/authorize";
import { adminCopy, adminLocale } from "@/lib/admin/locale";
import { can, type Role } from "@/lib/admin/permissions";
import { getProgressDays, getProgressWeeks, type ProgressRow } from "@/lib/admin/progress";
import { getDictionary } from "@/lib/i18n";

export async function generateMetadata() {
  return { title: (await adminCopy()).adminProgress.page.title };
}

/** Reads orders and website coverage as the caller. Never prerendered. */
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/**
 * Records and streaks (S11) cover every counted week and day so far: read only
 * back to when counting began, reuse the scorecard's weeks when they reach far
 * enough, and skip the daily read until some family has its 4 clean weeks.
 * A failed read is "unavailable", never an empty "no records".
 */
async function loadRecords(rows: ProgressRow[], role: Role): Promise<Records | null> {
  try {
    const span = recordSpan(rows[0].settings);
    const weeks = !span || span.weeks <= rows.length ? rows : await getProgressWeeks(span.weeks);
    if (!weeks) return null;
    const counted = countedWeeks(weeks);
    const ready = counted.trading >= RECORD_WEEKS || counted.web >= RECORD_WEEKS;
    const days = span && ready ? await getProgressDays(span.days) : [];
    if (!days) return null;
    return buildRecords({ weeks, days, role });
  } catch {
    return null;
  }
}

/**
 * Weekly scorecard (analytics plan F1, slice S3). Every staff role may read it;
 * the database returns money only to the Owner and Manager, and the model
 * drops money rows for anyone else.
 */
export default async function ProgressPage({ searchParams }: Props) {
  const [staff, params, locale] = await Promise.all([currentStaff(), searchParams, adminLocale()]);
  if (!staff || !can(staff.role, "orders.view")) redirect("/admin/sign-in");
  const t = getDictionary(locale);
  const back = can(staff.role, "analytics.view")
    ? { href: "/admin/more/analytics", label: t.admin.reports.title }
    : { href: "/admin/more", label: t.admin.common.more };

  const rows = await getProgressWeeks(13);
  let card = null;
  try {
    card = rows && buildScorecard(rows, staff.role, typeof params.week === "string" ? params.week : undefined);
  } catch {
    // An inconsistent history is unavailable, never an empty or zero scorecard.
    card = null;
  }
  if (!card || !rows) return <ProgressUnavailable t={t} locale={locale} back={back}/>;

  // "What changed" (S10) for the selected week. Money parts only for roles that
  // may see money; Activity Log entries only for the roles that log serves.
  const week = rows.find(r => r.start === card.selected)!;
  // Delivery by zone and reason (S12) covers the scorecard's own weeks, so each
  // zone is judged against its own history with the same coverage.
  const [data, records, deliveries, speed] = await Promise.all([
    getWeekChanges(
      { start: week.start, end: week.end, now: week.settings.now, tradingSince: week.settings.tradingSince },
      { finance: card.finance, activity: can(staff.role, "products.view") },
    ),
    loadRecords(rows, staff.role),
    getDeliveryWeeks(rows[0].start, rows[rows.length - 1].start),
    getOrderSpeed(week),
  ]);
  let changes = null;
  try {
    changes = data && buildChanges({ rows, start: card.selected, ...data, finance: card.finance });
  } catch {
    changes = null;
  }
  let service = null;
  try {
    service = deliveries && buildService({ card, rows, weeks: deliveries });
  } catch {
    // Weeks that do not line up are unavailable, never an empty "nothing failed".
    service = null;
  }
  const retry = `${PROGRESS_PATH}?week=${card.selected}`;
  // Plan W1 order: goals (S9) under the header, the weekly scorecard, What
  // changed (S10), Records and streaks (S11), then Service (S12 and S13).
  return <ProgressScorecard card={card} t={t} locale={locale} back={back}
    goals={<Goals weeks={rows} role={staff.role} locale={locale}/>}>
    <WhatChanged changes={changes} t={t} locale={locale} finance={card.finance} retry={retry}/>
    <RecordsStreaks records={records} t={t} locale={locale} retry={retry}/>
    <ServiceSection service={service} t={t} locale={locale} retry={retry}/>
    <OrderSpeed weeks={speed} holdUntil={card.verdictsFrom} retry={retry}/>
  </ProgressScorecard>;
}
