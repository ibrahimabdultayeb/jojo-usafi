"use client";

import { useState } from "react";
import { fill } from "@/lib/i18n";
import { RULES } from "@/lib/admin/progress/index";
import { speedVerdict, stages, type SpeedWeek, type Stage } from "@/lib/admin/order-speed";
import { useAdminCopy, useAdminLocale } from "../../AdminLocale";
import { Segment } from "../../kit/Segment";
import { comparison } from "../scorecard-model";
import { RollingNumber } from "../../charts/RollingNumber";
import { Crossfade, useChartMotion } from "../../charts/motion";
import overview from "../../overview/overview.module.css";
import { formatValue, longDate, shortDate, noteText, reasonText, unitWords } from "../format";
import { SpeedPlot, centre } from "./SpeedPlot";
import css from "./speed.module.css";

export function OrderSpeed({ weeks, holdUntil, retry }: {
  weeks: SpeedWeek[] | null; holdUntil: string | null; retry: string;
}) {
  const copy = useAdminCopy(), locale = useAdminLocale();
  const { adminSpeed: t, adminProgress: p } = copy;
  const reduced = useChartMotion();
  const [stage, setStage] = useState<Stage>("confirm");
  const [index, select] = useState(7);
  const [hover, highlight] = useState<number | null>(null);
  if (!weeks) return <section className={overview.card}>
    <h2>{t.title}</h2>
    <p role="status">{t.failed} <a href={retry}>{copy.adminGoals.retry}</a></p>
  </section>;

  const active = hover ?? index;
  const week = weeks[active], value = week.stages[stage];
  const date = longDate(locale), short = shortDate(locale), words = unitWords(copy);
  const minutes = (n: number | null) => n == null ? "—" :
    n > 0 && n < 1 ? "<1 " + words.minutes : formatValue("minutes", n, words);
  const count = (w: SpeedWeek) => w.cell.state === "notTrading" ? "—" : w.stages[stage].n;
  const outside = week.cell.state === "notTrading" ? p.states.notTrading :
    !week.due ? (week.pending ? t.noDue : t.none) : fill(t.summary, { hits: week.hits, due: week.due })
      + (week.due >= RULES.rate.minTotal ? " · " + formatValue("percent", week.hits / week.due, words) : "");
  const verdict = comparison(speedVerdict(weeks, stage), !!holdUntil);
  const explanation = verdict.reason && reasonText(copy, verdict.reason, "minutes", locale);
  // Crossfade different histories. With the same dates and gaps, move the points together.
  const plotKey = weeks[7].start + (reduced ? stage : weeks.map(w => Number(!!w.stages[stage].n)).join(""));

  return <section className={`${overview.card} ${css.speed}`} aria-labelledby="speed-title" id="order-speed">
    <div className={css.bar}><h2 id="speed-title">{t.title}</h2><span>{t.span}</span></div>
    <Segment<Stage> size="sm" label={t.stage} value={stage} onChange={setStage}
      items={stages.map(value => ({ value, label: t[value] }))}/>
    <div className={css.bar}>
      <span><Crossfade id={week.start}>{fill(p.page.weekOf, { date: date(week.start) })}{week.cell.state !== "covered" && " · " + p.states[week.cell.state]}</Crossfade></span>
      <span>{t.mins}</span>
    </div>
    <div className={css.plot} onPointerLeave={() => highlight(null)}>
      <Crossfade id={plotKey}><SpeedPlot weeks={weeks} stage={stage} empty={t.empty}/></Crossfade>
      {weeks.map((w, i) => {
        const v = w.stages[stage];
        return <button type="button" key={w.start} className={css.point} style={{ left: centre(i) }}
          aria-label={[date(w.start), p.states[w.cell.state], t.median, minutes(v.median),
            t.most, minutes(v.p80), t.sample, count(w)].join(", ")}
          onPointerEnter={e => { if (e.pointerType === "mouse") highlight(i); }}
          onFocus={() => { select(i); highlight(null); }} onClick={() => select(i)}
          aria-pressed={i === index} data-active={i === active}>
          <span>{short(w.start)}</span>
        </button>;
      })}
    </div>
    <dl className={css.numbers} aria-live="polite" aria-atomic="true">
      <div><dt><i className={css.median}/>{t.median}</dt><dd><RollingNumber value={value.median} format={minutes}/></dd></div>
      <div><dt><i className={css.p80}/>{t.most}</dt><dd><RollingNumber value={value.p80} format={minutes}/></dd></div>
      <div><dt>{t.sample}</dt><dd><RollingNumber value={week.cell.state === "notTrading" ? null : value.n}/></dd></div>
    </dl>
    <div className={css.outside}>
      <div><strong>{t.outside}</strong><span>{t.within}</span></div>
      <div><strong><Crossfade id={outside}>{outside}</Crossfade></strong>{!!week.pending && <span>{t.waiting} · {week.pending}</span>}</div>
    </div>
    <details className={css.rules}>
      <summary>{t.how}</summary>
      <p><strong>{t.comparison} · {date(weeks[7].start)}</strong></p>
      <p>{verdict.verdict && <strong>{p.verdicts[verdict.verdict]} · </strong>}{explanation}</p>
      {verdict.notes.map((note, i) => <p key={i}>{noteText(copy, note, "minutes", locale)}</p>)}
      <p>{t.what}</p><p>{t.clock}</p><p>{t.steps}</p><p>{t.rules}</p>
    </details>
  </section>;
}
