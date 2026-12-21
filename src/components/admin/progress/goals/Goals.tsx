import { Rail } from "@/components/admin/charts/Rail";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { formatPeriod } from "@/lib/admin/format";
import { addDays } from "@/lib/admin/progress/index";
import { getGoals } from "@/lib/admin/goals";
import type { GoalSummary } from "@/lib/admin/goals-model";
import type { Role } from "@/lib/admin/permissions";
import type { ProgressRow } from "@/lib/admin/progress";
import { fill, getDictionary, type Locale } from "@/lib/i18n";
import { longDate } from "../format";
import { GoalForm } from "./GoalForm";
import { goalValue, monthLabel } from "./format";
import css from "./goals.module.css";

function GoalRow({ row, locale, compact }: { row: GoalSummary["rows"][number]; locale: Locale; compact: boolean }) {
  const { adminGoals: t, adminProgress: p } = getDictionary(locale);
  const { goal, start, pace, scheduled } = row;
  const metric = goal.metric;
  const value = (n: number) => goalValue(metric, n, locale);
  const period = goal.period === "month" ? monthLabel(start, locale)
    : formatPeriod(start, addDays(start,6), locale);
  const name = p.metrics[metric];
  const count = pace && "perDay" in pace ? pace : null;
  const time = metric === "timeToConfirm";
  const status = scheduled ? fill(t.scheduled, { date: longDate(locale)(start) })
    : pace ? t[pace.status] : t.unknown;
  const paceNote = count ? fill(t.expected, { value: value(count.expected) }) : time ? t.lower : t.higher;
  const text = pace ? value(pace.actual) + " / " + value(goal.target) : "";
  const tone = pace?.status === "behind" ? "warning" : pace?.status === "early" ? "muted"
    : pace?.status === "reached" || pace?.status === "ahead" ? "positive" : "accent";
  return <li className={css.row} data-goal={metric} data-period={goal.period}>
    <div className={css.measure}>
      <strong>{compact && <>{t.goal} · </>}{name}</strong>
      <small>{scheduled ? t[goal.period] : period}</small>
    </div>
    <div className={css.progress}>
      <div className={css.figures}>
        {pace && <><b>{value(pace.actual)}</b><span aria-hidden>/</span></>}
        <span>{!pace && t.goal + " "}{value(goal.target)}</span>
      </div>
      {pace && <Rail label={name} share={pace.fraction} tone={tone} text={text}/>}
      {count && !compact && <small>{count.weighted ? t.weighted : t.straight}</small>}
    </div>
    <div className={css.details}>
      <span className={css.status} data-tone={pace ? tone : "muted"}>{status}</span>
      {pace && !compact && <small>{paceNote}</small>}
      {count && !compact && count.perDay > 0 && <small>{fill(count.remaining > 1 ? t.daily
        : count.remaining ? t.tomorrow : t.today, { n: value(count.perDay), d: count.remaining })}</small>}
    </div>
  </li>;
}

export async function Goals({ weeks, role, locale, compact = false }: {
  weeks: ProgressRow[]; role: Role; locale: Locale; compact?: boolean;
}) {
  const report = await getGoals(weeks, role, compact);
  const t = getDictionary(locale).adminGoals;
  if (!report) return <div className={css.error} role="status">
    <AdminIcon name="error" size={20}/>{t.failedRead}<a href="">{t.retry}</a>
  </div>;
  const { today, rows, suggestions } = report;
  if (compact && !rows.length) return null;
  return <section aria-label={t.title} data-goals={compact ? "compact" : "full"}
    className={compact ? css.compact : css.panel}>
    {!compact && <div className={css.top}>
      <div className={css.heading}>
        <AdminIcon name="progress" size={20}/>
        <h2>{t.title}</h2>
        <small>{fill(t.asOf, { date: longDate(locale)(today) })}</small>
      </div>
      {suggestions && <GoalForm today={today} suggestions={suggestions} goals={rows.map(r => r.goal)}/>}
    </div>}
    {rows.length ? <ul>
      {(compact ? rows.slice(0,1) : rows).map(row =>
        <GoalRow key={[row.goal.metric,row.goal.period,row.start].join("/")} row={row} locale={locale} compact={compact}/>)}
    </ul> : <div className={css.empty}>
      <strong>{t.empty}</strong>
      <p>{suggestions ? t.emptyOwner : t.emptyStaff}</p>
    </div>}
  </section>;
}
