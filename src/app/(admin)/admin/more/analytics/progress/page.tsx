import { redirect } from "next/navigation";
import { ProgressScorecard, ProgressUnavailable } from "@/components/admin/progress/ProgressScorecard";
import { buildScorecard } from "@/components/admin/progress/scorecard-model";
import { currentStaff } from "@/lib/admin/authorize";
import { adminCopy, adminLocale } from "@/lib/admin/locale";
import { can } from "@/lib/admin/permissions";
import { getProgressWeeks } from "@/lib/admin/progress";
import { getDictionary } from "@/lib/i18n";

export async function generateMetadata() {
  return { title: (await adminCopy()).adminProgress.page.title };
}

/** Reads orders and website coverage as the caller. Never prerendered. */
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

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
  if (!card) return <ProgressUnavailable t={t} locale={locale} back={back}/>;
  return <ProgressScorecard card={card} t={t} locale={locale} back={back}/>;
}
