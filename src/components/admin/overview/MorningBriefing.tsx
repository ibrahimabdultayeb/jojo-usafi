import { Suspense } from "react";
import { briefingPeriod, buildBriefing } from "@/lib/admin/briefing";
import type { DashboardSummary, getDashboardDeliveries, getDashboardStock } from "@/lib/admin/dashboard";
import type { Role } from "@/lib/admin/permissions";
import { getProgressDays, type getProgressWeeks } from "@/lib/admin/progress";
import { fill, getDictionary, type Locale } from "@/lib/i18n";
import { BriefingRows } from "./BriefingRows";
import { Retry } from "./DashboardCard";
import styles from "./briefing.module.css";
import overview from "./overview.module.css";
import weekly from "./weekly.module.css";

type Props = {
  locale: Locale; role: Role; now: Date; retry: string;
  summary: Promise<DashboardSummary | null>;
  queue: ReturnType<typeof getDashboardDeliveries>;
  stock: ReturnType<typeof getDashboardStock>;
  weeks: ReturnType<typeof getProgressWeeks>;
};

async function Sentences({ locale, role, now, retry, summary, queue, stock, weeks }: Props) {
  const t = getDictionary(locale).adminOverview;
  // Share Monday's read with the weekly card. The other six days need the
  // day series for yesterday, irrespective of the selected dashboard range.
  const [snapshot, deliveries, watch, progress] = await Promise.all([
    summary, queue, stock, briefingPeriod(now).monday ? weeks : getProgressDays(),
  ]);
  const { lines, incomplete } = buildBriefing({
    now, role, locale, actions: snapshot?.now ?? null, stock: watch,
    queue: deliveries && { count: deliveries.rows.length, oldest: deliveries.context.confirm },
    history: progress?.map(row => row.completedOrders) ?? null,
  });
  const extra = lines.length - 3;
  return <>
    {lines.length > 0 && <BriefingRows lines={lines} less={t.briefing.less}
      more={extra === 1 ? t.briefing.moreOne : fill(t.briefing.more, { count: extra })}/>}
    {incomplete && <Retry href={retry} t={t}/>}
  </>;
}

export function MorningBriefing(props: Props) {
  const t = getDictionary(props.locale).adminOverview.briefing;
  return <section className={weekly.panel} aria-labelledby="overview-briefing">
    <div className={weekly.header}><h2 id="overview-briefing">{t.title}</h2></div>
    <Suspense fallback={<div className={styles.pending} aria-busy="true">
      <span className={overview.placeholder}/><span className={overview.placeholder}/><span className={overview.placeholder}/>
    </div>}>
      <Sentences {...props}/>
    </Suspense>
  </section>;
}
