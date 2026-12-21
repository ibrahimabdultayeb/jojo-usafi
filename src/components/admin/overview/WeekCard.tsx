import type { Role } from "@/lib/admin/permissions";
import { Goals } from "../progress/goals/Goals";
import Link from "@/components/ui/LoadingLink";
import { adminHref } from "@/lib/admin/dashboard-range";
import { PROGRESS_PATH } from "../progress/scorecard-model";
import { AnimatedList } from "@/components/ui/AnimatedList";
import { getDictionary, type Locale } from "@/lib/i18n";
import { formatPeriod } from "@/lib/admin/format";
import type { getProgressWeeks } from "@/lib/admin/progress";
import { AdminIcon } from "../kit/AdminIcon";
import { VerdictBadge } from "./VerdictBadge";
import { weeklySnapshot } from "./weekly";
import styles from "./weekly.module.css";

type Props = { role: Role; weeks: ReturnType<typeof getProgressWeeks>; locale: Locale; retry: string };
const glyph = { completedOrders: "completed", visits: "website", conversion: "reports" } as const;

async function Results({ role, weeks, locale, retry }: Props) {
  const { adminOverview: { weekly: t, retry: tryAgain }, journey } = getDictionary(locale);
  const rows = await weeks;
  const snapshot = weeklySnapshot(rows ?? [], locale);
  const progress = <Link className={styles.progress} prefetch={false}
    href={adminHref(PROGRESS_PATH, locale, snapshot ? { week: snapshot.start } : undefined)}>
    {t.seeProgress} <AdminIcon name="arrowRight" size={16}/>
  </Link>;
  if (!snapshot) return <div className={styles.header} role="status">
    <h2 id="overview-week">{t.unavailable}</h2>
    <a href={retry}>{tryAgain} <AdminIcon name="arrowRight" size={16}/></a>
    {progress}
  </div>;

  return <>
    <div className={styles.header}>
      <h2 id="overview-week">{snapshot.monday ? t.lastWeek : t.thisWeek}</h2>
      <span>{formatPeriod(snapshot.start, snapshot.end, locale)}</span>
      {snapshot.holiday && <span className={styles.tag}>{t.holiday}</span>}
      {snapshot.demo && <span className={styles.demo}><AdminIcon name="info" size={16}/>{t.demo}</span>}
      {progress}
    </div>
    <AnimatedList as="ul" className={styles.rows} resetKey={snapshot.start}>
      {snapshot.rows.map(row => <li key={row.key} data-week-metric={row.key}>
        <div className={styles.metric}>
          <h3><AdminIcon name={glyph[row.key]} size={16}/>{row.key === "completedOrders" ? journey.completed : t[row.key]}</h3>
          {row.value != null && <strong>{row.value}</strong>}
        </div>
        <VerdictBadge status={row.status} locale={locale}/>
        <p>{row.explanation}</p>
      </li>)}
    </AnimatedList>
    {rows && <Goals weeks={rows} role={role} locale={locale} compact/>}
  </>;
}

export function WeekCard(props: Props) {
  return <section className={styles.panel} aria-labelledby="overview-week">
    <Results {...props}/>
  </section>;
}
