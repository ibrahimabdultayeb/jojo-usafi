import { AnimatedList } from "@/components/ui/AnimatedList";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { Rail } from "@/components/admin/charts/Rail";
import { Retry } from "@/components/admin/overview/DashboardCard";
import overview from "@/components/admin/overview/overview.module.css";
import { REASONS, type ReasonCode } from "@/lib/admin/delivery";
import type { CoverageState } from "@/lib/admin/progress/index";
import { fill, type Dictionary, type Locale } from "@/lib/i18n";
import {
  attemptsCaption, failedCaption, formatValue, longDate, reasonText, retriesLine, sentLine, unitWords, type UnitWords,
} from "./format";
import { ProgressNumber } from "./ProgressNumber";
import { Verdict } from "./ProgressScorecard";
import { ServiceViews } from "./ServiceViews";
import { ZONE_LIMIT, type ReasonRow, type Service, type ZoneRow } from "./service-model";
import css from "./progress.module.css";

type Ctx = { t: Dictionary; locale: Locale; words: UnitWords };
const percent = (n: number, words: UnitWords) => formatValue("percent", n, words);

function reasonLabel(t: Dictionary, reason: ReasonCode) {
  return t.admin.order.failureReasons[REASONS.indexOf(reason)] ?? reason;
}

/** A big figure and its caption on one baseline. */
function Figure({ value, caption, unit = "count", words }: { value: number; caption: string; unit?: "count" | "percent"; words: UnitWords }) {
  return <p className={css.figureLine}><ProgressNumber value={value} unit={unit} words={words} className={css.figureValue}/>
    <span className={css.figureCaption}>{caption}</span></p>;
}

function Totals({ service, ctx }: { service: Service; ctx: Ctx }) {
  const { t, words } = ctx;
  const s = t.adminProgress.service, { totals, overall } = service;
  const rate = overall?.value ?? null;
  const failed = failedCaption(t, totals.failed);
  const retries = retriesLine(t, totals.retries);
  return <div className={css.figures}>
    <div className={css.figure}>
      {rate !== null
        ? <Figure value={rate} unit="percent" caption={t.adminProgress.metrics.firstTimeDelivery} words={words}/>
        : <p className={css.figureLine}><span className={css.figureCaption}>{t.adminProgress.metrics.firstTimeDelivery}</span></p>}
      <p className={css.figureSub}>{sentLine(t, totals.firstTime, totals.sent)}</p>
      {overall && <Verdict c={overall.verdict} state={overall.state} t={t}/>}
    </div>
    <div className={css.figure}>
      {failed ? <Figure value={totals.failed} caption={failed} words={words}/>
        : <p className={css.figureLine}><span className={css.figureNone}>{s.failedNone}</span></p>}
      {(retries || totals.notReturned > 0) && <p className={css.figureSub}>
        {[retries, totals.notReturned > 0 ? fill(s.notReturned, { count: totals.notReturned }) : null].filter(Boolean).join(" · ")}
      </p>}
    </div>
    <div className={css.figure}>
      <Figure value={totals.attempts} caption={attemptsCaption(t, totals.attempts)} words={words}/>
    </div>
  </div>;
}

/** `state` is the week's trading coverage: a week still running badges as "Partial week", not as covered. */
function ZoneItem({ zone, state, ctx }: { zone: ZoneRow; state: CoverageState; ctx: Ctx }) {
  const { t, locale, words } = ctx;
  const s = t.adminProgress.service;
  const retries = retriesLine(t, zone.retries);
  const extra = [retries, zone.notReturned > 0 ? fill(s.notReturned, { count: zone.notReturned }) : null].filter(Boolean);
  return <li className={css.zone} data-align="">
    <span className={css.zoneName} data-text="">{zone.name ?? s.noZone}
      {zone.reasons.length > 0 && <small>{zone.reasons.map(r => fill(s.zoneReason, { reason: reasonLabel(t, r.reason), count: r.failed })).join(" · ")}</small>}
    </span>
    <span className={css.zoneCell} data-area="sent"><span className={css.cellLabel}>{s.sent}</span>
      <span className={css.zoneFigure}><ProgressNumber value={zone.sent} unit="count" words={words} className={css.zoneValue}/></span></span>
    <span className={css.zoneCell} data-area="first"><span className={css.cellLabel}>{t.adminProgress.metrics.firstTimeDelivery}</span>
      {zone.rate !== null
        ? <span className={css.zoneFigure}><ProgressNumber value={zone.rate} unit="percent" words={words} className={css.zoneValue}/>
          <small>{fill(s.shareOf, { count: zone.firstTime, total: zone.sent })}</small></span>
        : zone.sent > 0
          ? <span className={css.zoneFigure}><ProgressNumber value={zone.firstTime} unit="count" words={words} className={css.zoneValue}/>
            <small>{fill(s.ofSent, { sent: zone.sent })}</small></span>
          : <span className={css.dash}><span aria-hidden="true">—</span><span className="kit-sr">{s.noneSent}</span></span>}</span>
    <span className={css.zoneCell} data-area="failed"><span className={css.cellLabel}>{s.failedCol}</span>
      <span className={css.zoneFigure}><ProgressNumber value={zone.failed} unit="count" words={words} className={css.zoneValue}/></span>
      {extra.length > 0 && <small className={css.zoneExtra}>{extra.join(" · ")}</small>}</span>
    <span className={css.zoneCell} data-area="trip"><span className={css.cellLabel}>{s.trip}</span>
      {zone.trip
        ? <span className={css.zoneFigure}><ProgressNumber value={zone.trip.minutes} unit="minutes" words={words} className={css.zoneValue}/></span>
        : <span className={css.dash}><span aria-hidden="true">—</span><span className="kit-sr">{s.noTrip}</span></span>}</span>
    <span className={css.zoneVerdict} data-area="verdict">
      {zone.verdict ? <Verdict c={zone.verdict} state={state} t={t}/> : <span className={css.countsOnly}>{s.countsOnly}</span>}
    </span>
    {zone.verdict && <span className={css.zoneWhy}>{reasonText(t, zone.verdict.reason, "percent", locale)}</span>}
  </li>;
}

function Zones({ service, ctx }: { service: Service; ctx: Ctx }) {
  const s = ctx.t.adminProgress.service;
  if (!service.zones.length) return <p className={css.quiet}>{s.noDeliveries}</p>;
  const shown = service.zones.slice(0, ZONE_LIMIT), rest = service.zones.slice(ZONE_LIMIT);
  return <div className={css.zoneTable}>
    <div className={css.zoneHead} data-align="" aria-hidden="true">
      <span>{s.zone}</span><span>{s.sent}</span><span>{ctx.t.adminProgress.metrics.firstTimeDelivery}</span>
      <span>{s.failedCol}</span><span>{s.trip}</span><span>{s.verdict}</span>
    </div>
    <AnimatedList as="ul" className={css.zoneList} resetKey={service.week}>
      {shown.map(z => <ZoneItem key={z.id ?? "none"} zone={z} state={service.state} ctx={ctx}/>)}
    </AnimatedList>
    {rest.length > 0 && <details className={css.more}>
      <summary className={css.moreToggle}>
        <span className={css.whenClosed}>{fill(s.showAll, { count: service.zones.length })}</span>
        <span className={css.whenOpen}>{s.showFewer}</span>
        <AdminIcon name="chevronDown" size={16}/>
      </summary>
      <ul className={css.zoneList}>{rest.map(z => <ZoneItem key={z.id ?? "none"} zone={z} state={service.state} ctx={ctx}/>)}</ul>
    </details>}
  </div>;
}

function ReasonItem({ row, total, ctx }: { row: ReasonRow; total: number; ctx: Ctx }) {
  const { t, words } = ctx;
  const s = t.adminProgress.service;
  const text = row.share !== null ? percent(row.share, words) : fill(s.shareOf, { count: row.failed, total });
  return <li className={css.reasonRow} data-align="">
    <span className={css.reasonName} data-text="">{reasonLabel(t, row.reason)}</span>
    <span className={css.zoneCell} data-area="failed"><span className={css.cellLabel}>{s.failedCol}</span>
      <span className={css.zoneFigure}><ProgressNumber value={row.failed} unit="count" words={words} className={css.zoneValue}/></span></span>
    <span className={css.reasonShare} data-area="share"><span className={css.cellLabel}>{s.share}</span>
      <Rail share={total > 0 ? row.failed / total : 0} label={`${s.share}: ${reasonLabel(t, row.reason)}`} text={text}/></span>
    <span className={css.zoneCell} data-area="lost"><span className={css.cellLabel}>{s.notReturnedCol}</span>
      <span className={css.zoneFigure}><ProgressNumber value={row.notReturned} unit="count" words={words} className={css.zoneValue}/></span></span>
  </li>;
}

function Reasons({ service, ctx }: { service: Service; ctx: Ctx }) {
  const s = ctx.t.adminProgress.service;
  const total = service.totals.failed;
  return <div className={css.reasonTable}>
    <div className={css.reasonHead} data-align="" aria-hidden="true">
      <span>{s.reason}</span><span>{s.failedCol}</span><span>{s.share}</span><span>{s.notReturnedCol}</span>
    </div>
    <ul className={css.zoneList}>{service.reasons.map(r => <ReasonItem key={r.reason} row={r} total={total} ctx={ctx}/>)}</ul>
    {total === 0 && <p className={css.quiet}>{s.noFailures}</p>}
  </div>;
}

/** Plan F10 / slice S12: delivery success and failed attempts, by zone and by reason. No money. */
export function ServiceSection({ service, t, locale, retry }: {
  service: Service | null; t: Dictionary; locale: Locale; retry: string;
}) {
  const s = t.adminProgress.service;
  const ctx: Ctx = { t, locale, words: unitWords(t) };
  const quiet = service && service.totals.sent === 0 && service.totals.attempts === 0 && service.totals.failed === 0;
  return <section className={`${overview.card} ${css.service}`} aria-labelledby="progress-service">
    <header className={css.changesHead}>
      <h2 id="progress-service" className={css.title}>{s.title}</h2>
      {service && <p>{fill(s.intro, { date: longDate(locale)(service.week) })}</p>}
    </header>
    {!service ? <Retry href={retry} t={t.adminOverview}/>
      // The badge names the state; the line under it explains, without repeating it (main's style).
      : service.empty ? <div className={css.serviceEmpty}>
        <Verdict c={{ verdict: null, reason: service.empty, direction: null, notes: [], held: false }} state={service.state} t={t}/>
        <p className={css.quiet}>{reasonText(t, service.empty, "percent", locale)}</p>
      </div>
      : quiet ? <p className={css.quiet}>{s.noDeliveries}</p>
      : <>
        <Totals service={service} ctx={ctx}/>
        <ServiceViews labels={{ view: s.view, byZone: s.byZone, byReason: s.byReason }}
          zones={<Zones service={service} ctx={ctx}/>} reasons={<Reasons service={service} ctx={ctx}/>}/>
        <p className={css.footnote}><AdminIcon name="info" size={16}/><span>{s.rule}</span></p>
      </>}
  </section>;
}
