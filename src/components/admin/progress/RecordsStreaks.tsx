import { AnimatedList } from "@/components/ui/AnimatedList";
import { AdminIcon, type AdminIconName } from "@/components/admin/kit/AdminIcon";
import { Rail } from "@/components/admin/charts/Rail";
import { Retry } from "@/components/admin/overview/DashboardCard";
import overview from "@/components/admin/overview/overview.module.css";
import { formatPeriod } from "@/lib/admin/format";
import { addDays, RULES, type ShopDate } from "@/lib/admin/progress/index";
import { fill, type Dictionary, type Locale } from "@/lib/i18n";
import { dayDate, longDate, pausedText, streakLength, unitWords, type UnitWords } from "./format";
import { ProgressNumber } from "./ProgressNumber";
import { RECORD_WEEKS, type Best, type RecordRow, type Records, type Run, type Streak, type StreakId } from "./records-model";
import css from "./progress.module.css";

const STREAK_ICON: Record<StreakId, AdminIconName> = {
  ordersTypical: "completed", visitsTypical: "website", deliveries: "outForDelivery", stock: "inventory",
};

function Waiting({ records, t }: { records: Records; t: Dictionary }) {
  const r = t.adminProgress.records, p = t.adminProgress.page;
  const meter = (label: string, n: number) => {
    const count = Math.min(n, RECORD_WEEKS);
    return <div className={css.meter}><span>{label}</span>
      <Rail share={count / RECORD_WEEKS} label={`${r.title}: ${label}`} text={fill(r.progress, { count })}/></div>;
  };
  return <div className={css.waiting}>
    <p className={css.waitingText} data-align=""><AdminIcon name="pending" size={20}/>
      <span data-text=""><b>{r.waitingTitle}</b> {r.waitingBody}</span></p>
    <div className={css.waitingMeters}>
      {meter(p.orders, records.counted.trading)}
      {meter(p.website, records.counted.web)}
    </div>
  </div>;
}

function BestCell({ best, label, empty, when, row, words, t }: {
  best: Best | null; label: string; empty: string; when: (day: ShopDate) => string;
  row: RecordRow; words: UnitWords; t: Dictionary;
}) {
  return <span className={css.best}>
    <span className={css.bestLabel}>{label}</span>
    {best ? <>
      <ProgressNumber value={best.value} unit={row.unit} words={words} className={css.bestValue}/>
      <span className={css.bestWhen}>{when(best.start)}</span>
      {best.fresh && <span className={css.newRecord}><AdminIcon name="success" size={16}/>{t.adminProgress.records.newRecord}</span>}
    </> : <span className={css.none}>{empty}</span>}
  </span>;
}

function Table({ rows, t, locale }: { rows: RecordRow[]; t: Dictionary; locale: Locale }) {
  const r = t.adminProgress.records, p = t.adminProgress;
  const words = unitWords(t), long = longDate(locale), day = dayDate(locale);
  const week = (start: ShopDate) => fill(p.page.weekOf, { date: long(start) });
  return <div className={css.recordTable}>
    <div className={css.recordHead} data-align="" aria-hidden="true">
      <span>{p.page.measure}</span><span>{r.bestWeek}</span><span>{r.bestDay}</span>
    </div>
    <AnimatedList as="ul" className={css.recordList}>
      {rows.map(row => <li key={row.id} className={css.record} data-align="">
        <span className={css.recordName} data-text="">{p.metrics[row.id]}</span>
        <BestCell best={row.week} label={r.bestWeek} empty={r.noWeek} when={week} row={row} words={words} t={t}/>
        <BestCell best={row.day} label={r.bestDay} empty={r.noDay} when={day} row={row} words={words} t={t}/>
      </li>)}
    </AnimatedList>
  </div>;
}

function StreakCard({ s, t, locale }: { s: Streak; t: Dictionary; locale: Locale }) {
  const r = t.adminProgress.records;
  const kind = r.kinds[s.id];
  const long = longDate(locale);
  const span = (run: Run) => formatPeriod(run.from, s.grain === "week" ? addDays(run.to, 6) : run.to, locale);
  const longestNow = !!s.current && !!s.longest && s.current.from === s.longest.from;
  return <li className={css.streak}>
    <p className={css.streakName} data-align=""><AdminIcon name={STREAK_ICON[s.id]} size={20}/><span data-text="">{kind.name}</span></p>
    <dl className={css.streakFigures}>
      <div>
        <dt>{r.now}</dt>
        <dd><b>{streakLength(t, s.grain, s.current?.length ?? 0, "now")}</b>
          {s.current && <small>{fill(r.since, { date: long(s.current.from) })}</small>}
          {longestNow && <span className={css.newRecord}><AdminIcon name="success" size={16}/>{r.longestNow}</span>}</dd>
      </div>
      <div>
        <dt>{r.longest}</dt>
        <dd><b>{streakLength(t, s.grain, s.longest?.length ?? 0, "ever")}</b>
          {s.longest && <small>{span(s.longest)}</small>}</dd>
      </div>
    </dl>
    <p className={css.streakHelp}>{kind.help}</p>
    {!!s.current?.paused && <p className={css.paused} data-align=""><AdminIcon name="pending" size={16}/>
      <span data-text="">{pausedText(t, s.grain, s.current.paused)}</span></p>}
  </li>;
}

/** Plan F9 / slice S11: best weeks and days so far, and habits kept going. */
export function RecordsStreaks({ records, t, locale, retry }: {
  records: Records | null; t: Dictionary; locale: Locale; retry: string;
}) {
  const r = t.adminProgress.records;
  const waiting = records && !records.ready.trading && !records.ready.web;
  return <section className={`${overview.card} ${css.records}`} aria-labelledby="progress-records">
    <header className={css.changesHead}>
      <h2 id="progress-records" className={css.title}>{r.title}</h2>
      {records && !waiting && <p>{r.intro}</p>}
    </header>
    {!records ? <Retry href={retry} t={t.adminOverview}/> : waiting ? <Waiting records={records} t={t}/> : <>
      {records.rows.length > 0 && <Table rows={records.rows} t={t} locale={locale}/>}
      {!records.ready.trading && <p className={css.quiet}>{fill(r.waitingTrading, { count: Math.min(records.counted.trading, RECORD_WEEKS) })}</p>}
      {!records.ready.web && <p className={css.quiet}>{fill(r.waitingWeb, { count: Math.min(records.counted.web, RECORD_WEEKS) })}</p>}
      <p className={css.quiet}>{fill(r.rule, { rate: RULES.rate.minTotal, orders: RULES.medianTime.minN })}</p>
      {records.streaks.length > 0 && <div className={css.streakBlock}>
        <h3>{r.streaks}</h3>
        <AnimatedList as="ul" className={css.streaks}>
          {records.streaks.map(s => <StreakCard key={s.id} s={s} t={t} locale={locale}/>)}
        </AnimatedList>
      </div>}
    </>}
  </section>;
}
