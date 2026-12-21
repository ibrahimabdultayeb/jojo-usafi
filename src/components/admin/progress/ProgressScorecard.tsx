import type { CSSProperties, ReactNode } from "react";
import Link from "@/components/ui/LoadingLink";
import { AnimatedList } from "@/components/ui/AnimatedList";
import { AdminIcon, type AdminIconName } from "@/components/admin/kit/AdminIcon";
import { Rail } from "@/components/admin/charts/Rail";
import { Retry } from "@/components/admin/overview/DashboardCard";
import overview from "@/components/admin/overview/overview.module.css";
import { formatPeriod } from "@/lib/admin/format";
import { addDays, type CoverageState, type ShopDate } from "@/lib/admin/progress/index";
import { fill, type Dictionary, type Locale } from "@/lib/i18n";
import { longDate, noteText, reasonText, shortDate, unitWords, type UnitWords } from "./format";
import { ProgressNumber } from "./ProgressNumber";
import { GROUPS, PROGRESS_PATH, type Comparison, type ScoreRow, type Scorecard } from "./scorecard-model";
import { WeekLine, type WeekLineLabels } from "./WeekLine";
import css from "./progress.module.css";

const weekHref = (start: ShopDate) => `${PROGRESS_PATH}?week=${start}`;
type Back = { href: string; label: string };
type Ctx = { t: Dictionary; locale: Locale; words: UnitWords; selected: ShopDate; line: WeekLineLabels };

function stateLabel(t: Dictionary, state: CoverageState, day = false) {
  return state === "partial" && day ? t.adminProgress.states.partialDay : t.adminProgress.states[state];
}

/** ▲/▼ follow the number; green (better) or amber (worse) follow the verdict (plan §3.3). */
export function Verdict({ c, state, t }: { c: Comparison; state: CoverageState; t: Dictionary }) {
  const p = t.adminProgress;
  if (!c.verdict) {
    const known = state !== "covered";
    return <span className={css.verdict} data-tone="none">
      <i className={css.fill} data-state={known ? state : "unknown"}/>
      <span>{known ? stateLabel(t, state) : t.adminOverview.noCost}</span>
    </span>;
  }
  const tone = c.verdict === "tooEarly" ? "early" : c.verdict;
  const icon: AdminIconName = c.verdict === "tooEarly" ? "pending" : c.verdict === "same" ? "unchanged"
    : c.direction === "down" ? "arrowDown" : "arrowUp";
  return <span className={css.verdict} data-tone={tone}><AdminIcon name={icon} size={16}/><span>{p.verdicts[c.verdict]}</span></span>;
}

function Figure({ value, state, row, ctx }: { value: number | null; state: CoverageState; row: ScoreRow; ctx: Ctx }) {
  if (value !== null) return <ProgressNumber value={value} unit={row.unit} words={ctx.words}/>;
  if (state === "covered") return <span className={css.dash}>—</span>;
  return <span className={css.gapLabel}><i className={css.fill} data-state={state}/>{stateLabel(ctx.t, state)}</span>;
}

function Row({ row, ctx }: { row: ScoreRow; ctx: Ctx }) {
  const { t, locale } = ctx;
  const p = t.adminProgress;
  const reason = (c: Comparison) => reasonText(t, c.reason, row.unit, locale);
  const notes = [...new Set([row.verdict, row.vsTypical, row.vsPrevious]
    .flatMap(c => c?.notes ?? []).map(n => noteText(t, n, row.unit, locale)))];
  const compare = ([
    [p.page.againstTypical, row.vsTypical], [p.page.againstPrevious, row.vsPrevious],
  ] as const).filter((pair): pair is readonly [string, Comparison] => pair[1] !== null);
  return <li className={css.item}>
    <details className={css.row}>
      {/* No number and no verdict: the verdict line already names the state. */}
      <summary className={css.summary}
        data-blank={row.value === null && row.verdict.verdict === null && row.state !== "covered" ? "" : undefined}>
        <span className={css.cVerdict}><Verdict c={row.verdict} state={row.state} t={t}/></span>
        <span className={css.cMeasure}>{p.metrics[row.id]}</span>
        <span className={css.cNow}><span className={css.cap}>{p.page.thisWeek} </span>
          <Figure value={row.value} state={row.state} row={row} ctx={ctx}/></span>
        <span className={css.compare}>
          <span className={css.cBefore}><span className={css.cap}>{p.page.weekBefore} </span>
            {row.previous ? <Figure value={row.previous.value} state={row.previous.state} row={row} ctx={ctx}/> : <span className={css.dash}>—</span>}</span>
          <span className={css.cTypical}><span className={css.cap}>{p.page.typical} </span>
            {row.typical
              ? <span className={css.typical}><ProgressNumber value={row.typical.value} unit={row.unit} words={ctx.words}/>
                {row.typical.count < 4 && <small>{fill(p.page.typicalFrom, { count: row.typical.count })}</small>}</span>
              : <span className={css.dash}><span aria-hidden="true">—</span><span className="kit-sr">{p.page.noTypical}</span></span>}</span>
        </span>
        <span className={css.cWhy}>{reason(row.verdict)}</span>
        <AdminIcon name="chevronDown" size={16} className={css.chevron}/>
      </summary>
      <div className={css.panel}>
        <div className={css.detail}>
          {compare.length > 0 && <dl className={css.comparisons}>
            {compare.map(([label, c]) => <div key={label}>
              <dt>{label}</dt>
              <dd><Verdict c={c} state={row.state} t={t}/><span>{reason(c)}</span></dd>
            </div>)}
          </dl>}
          {notes.length > 0 && <ul className={css.notes}>
            {notes.map(text => <li key={text}><AdminIcon name="info" size={16}/><span>{text}</span></li>)}
          </ul>}
        </div>
        <WeekLine points={row.trend} unit={row.unit} selected={ctx.selected} words={ctx.words} locale={locale}
          labels={{ ...ctx.line, title: fill(p.page.trend, { count: row.trend.length }) }}/>
      </div>
    </details>
  </li>;
}

function Strip({ card, ctx }: { card: Scorecard; ctx: Ctx }) {
  const { t, locale } = ctx;
  const p = t.adminProgress.page;
  const short = shortDate(locale), long = longDate(locale);
  return <div className={css.strip}>
    <div className={css.stripLabels} aria-hidden="true"><span>{p.orders}</span><span>{p.website}</span></div>
    <ol className={css.weeks} style={{ "--weeks": card.weeks.length } as CSSProperties}>
      {card.weeks.map(w => {
        const [day, ...month] = short(w.start).split(" ");
        const label = [
          fill(p.weekOf, { date: long(w.start) }),
          `${p.orders}: ${stateLabel(t, w.trading)}`, `${p.website}: ${stateLabel(t, w.web)}`,
          ...(w.holiday ? [p.holiday] : []),
        ].join(". ");
        return <li key={w.start}>
          <Link prefetch={false} href={weekHref(w.start)} className={css.week} aria-label={label}
            aria-current={w.start === card.selected ? "date" : undefined}>
            <i className={css.fill} data-state={w.trading}/>
            <i className={css.fill} data-state={w.web}/>
            <small>{day}<span className={css.month}> {month.join(" ")}</span></small>
            {w.holiday ? <b className={css.dot}/> : <b className={css.noDot}/>}
          </Link>
        </li>;
      })}
    </ol>
  </div>;
}

function Header({ card, ctx, back }: { card: Scorecard | null; ctx: Pick<Ctx, "t" | "locale">; back: Back }) {
  const { t, locale } = ctx;
  const p = t.adminProgress.page;
  const step = (to: ShopDate | null, icon: AdminIconName, label: string) => to
    ? <Link prefetch={false} href={weekHref(to)} className={css.step} aria-label={label}><AdminIcon name={icon} size={20}/></Link>
    : <span className={css.step} data-disabled="true" aria-hidden="true"><AdminIcon name={icon} size={20}/></span>;
  return <header className={overview.header}>
    <div>
      <Link prefetch={false} className="admin-back" href={back.href}><AdminIcon name="arrowLeft" size={16}/> {back.label}</Link>
      <h1>{p.title}</h1>
      <p className={css.intro}>{p.intro}</p>
    </div>
    {card && <nav className={css.weekNav} aria-label={p.weeks}>
      {step(card.previousWeek, "chevronLeft", p.previousWeek)}
      <p className={css.weekLabel} aria-live="polite">
        <strong>{fill(p.weekOf, { date: shortDate(locale)(card.selected) })}</strong>
        <span>{formatPeriod(card.selected, addDays(card.selected, 6), locale)}</span>
      </p>
      {step(card.nextWeek, "chevronRight", p.nextWeek)}
    </nav>}
  </header>;
}

export function ProgressUnavailable({ t, locale, back }: { t: Dictionary; locale: Locale; back: Back }) {
  return <div lang={locale} className={overview.dashboard}>
    <Header card={null} ctx={{ t, locale }} back={back}/>
    <section className={overview.card}><Retry href={PROGRESS_PATH} t={t.adminOverview}/></section>
  </div>;
}

export function ProgressScorecard({ card, t, locale, back, goals, children }: {
  card: Scorecard; t: Dictionary; locale: Locale; back: Back;
  goals?: ReactNode;
  /** Sections under the scorecard, such as "What changed" (S10). */
  children?: ReactNode;
}) {
  const p = t.adminProgress;
  const ctx: Ctx = {
    t, locale, words: unitWords(t), selected: card.selected,
    line: {
      title: "", counted: p.page.counted, partial: p.page.partial, noData: p.page.noData,
      beforeClean: p.page.beforeClean, noCost: t.adminOverview.noCost, states: p.states,
    },
  };
  const top = card.rows.filter(r => r.top);
  const rest = card.rows.filter(r => !r.top);
  const meter = (label: string, n: number) => {
    const count = Math.min(n, 4);
    return <div className={css.meter}><span>{label}</span>
      <Rail share={count / 4} label={`${p.page.history}: ${label}`} text={fill(p.page.historyCount, { count })}/></div>;
  };

  return <div lang={locale} className={`${overview.dashboard} ${css.page}`}>
    <Header card={card} ctx={ctx} back={back}/>
    {goals}

    {card.verdictsFrom && <p className={css.notice} role="note">
      <AdminIcon name="pending" size={20}/><span>{fill(p.page.firstVerdicts, { date: longDate(locale)(card.verdictsFrom) })}</span>
    </p>}

    <section className={overview.card} aria-labelledby="progress-weeks">
      <h2 id="progress-weeks" className={css.title}>{p.page.weeks}</h2>
      <Strip card={card} ctx={ctx}/>
      <ul className={css.legend}>
        <li><i className={css.fill} data-state="covered"/>{p.page.counted}</li>
        <li><i className={css.fill} data-state="partial"/>{p.page.partial}</li>
        <li><i className={css.fill} data-state="untracked"/>{p.page.noData}</li>
        <li><i className={css.fill} data-state="beforeClean"/>{p.page.beforeClean}</li>
        {card.weeks.some(w => w.web === "possibleGap") && <li><i className={css.fill} data-state="possibleGap"/>{p.states.possibleGap}</li>}
        <li><b className={css.dot}/>{p.page.holiday}</li>
      </ul>
      <div className={css.history}>
        <h3>{p.page.history}</h3>
        {meter(p.page.orders, card.history.trading)}
        {meter(p.page.website, card.history.web)}
      </div>
    </section>

    {!card.anyCounted && <section className={`${overview.card} ${css.empty}`}>
      <h2>{p.page.emptyTitle}</h2>
      <p>{p.page.emptyBody}</p>
    </section>}

    <section className={`${overview.card} ${css.board}`} aria-labelledby="progress-scorecard">
      <h2 id="progress-scorecard" className={css.boardTitle}>{p.page.scorecard}</h2>
      <div className={css.head} aria-hidden="true">
        <span>{p.page.verdict}</span><span>{p.page.measure}</span><span>{p.page.thisWeek}</span>
        <span>{p.page.weekBefore}</span><span>{p.page.typical}</span><span>{p.page.why}</span><span/>
      </div>
      <AnimatedList as="ul" className={css.list} resetKey={card.selected}>
        {top.map(row => <Row key={row.id} row={row} ctx={ctx}/>)}
      </AnimatedList>
      {rest.length > 0 && <details className={css.more}>
        <summary className={css.moreToggle}>
          <span className={css.whenClosed}>{fill(p.page.showAll, { count: card.rows.length })}</span>
          <span className={css.whenOpen}>{p.page.showFewer}</span>
          <AdminIcon name="chevronDown" size={16}/>
        </summary>
        {GROUPS.map(group => {
          const list = rest.filter(r => r.group === group);
          return list.length > 0 && <section key={group} className={css.group}>
            <h3>{p.groups[group]}</h3>
            <AnimatedList as="ul" className={css.list} resetKey={card.selected + group}>
              {list.map(row => <Row key={row.id} row={row} ctx={ctx}/>)}
            </AnimatedList>
          </section>;
        })}
      </details>}
    </section>

    {children}

    {card.hasDemoOrders && <p className={css.footnote}><AdminIcon name="info" size={16}/><span>{p.page.demo}</span></p>}
  </div>;
}
