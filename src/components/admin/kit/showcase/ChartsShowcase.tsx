"use client";

import { useMemo, useRef, useState } from "react";
import type { DashboardDay } from "@/lib/admin/dashboard";
import { parseOverviewRange, presets, shopDate, type OverviewRange } from "@/lib/admin/dashboard-range";
import type { TrendMetric } from "@/lib/admin/dashboard-trend";
import { formatTsh } from "@/lib/admin/format";
import { getDictionary, type Locale } from "@/lib/i18n";
import { TrimRange } from "../../charts/TrimRange";
import { DailyBars } from "../../charts/DailyBars";
import { KpiMiniLine } from "../../charts/KpiMiniLine";
import { PipelineMeter, SellerMeter, StockMeter } from "../../charts/Meters";
import { RollingNumber } from "../../charts/RollingNumber";
import { chartPeriod } from "../../charts/period";
import theme from "../../charts/theme.module.css";
import styles from "./ChartsShowcase.module.css";

// Private kit fixtures only. Keep enough earlier dates for even the widest comparison.
const instant = new Date("2026-12-20T12:08:00+03:00");
const today = shopDate(instant);
const rows: DashboardDay[] = Array.from({ length: 100 }, (_, i) => {
  const day = shopDate(new Date(instant.getTime() - (99 - i) * 86_400_000));
  const orders = i === 95 ? 0 : i === 99 ? 3 : 2 + (i * 13 % 19);
  const revenue = orders * (15000 + (i * 5500 % 28000));
  const gross_profit = i === 95 ? null : i % 7 === 6 ? -56000 : Math.round(revenue * .24);
  return { day, orders, revenue, product_sales: i === 95 ? 50000 : revenue, gross_profit };
});
function sample(start: string, days: number) {
  const offset = rows.findIndex(row => row.day === start);
  return chartPeriod(rows.slice(offset, offset + days), { start, days }, "owner")!;
}
const history = sample(rows[50].day, 50);

export function ChartsShowcase() {
  const [locale, setLocale] = useState<Locale>("en");
  const [range, setRange] = useState(() => parseOverviewRange({}, instant));
  const [metric, setMetric] = useState<TrendMetric>("revenue");
  const [selected, select] = useState<string>();
  const start = useRef<HTMLButtonElement>(null);
  const t = getDictionary(locale).adminOverview;
  const current = useMemo(() => sample(range.start, range.days), [range.start, range.days]);
  const previous = useMemo(() => range.compare ? sample(range.previousStart, range.days) : undefined,
    [range.compare, range.previousStart, range.days]);
  const selectedDay = selected ?? current.dates[Math.max(0, range.days - (range.end === today ? 2 : 1))];
  const common = { locale, current, previous, today, selectedDay, onDayChange: select };
  function choose(next: OverviewRange) {
    setRange({ ...next, compare: range.compare });
    select(undefined);
  }

  return <section className={theme.theme + " " + styles.sample} lang={locale} aria-labelledby="kit-charts">
    <header className={styles.row}>
      <h2 id="kit-charts">{t.charts.sample}</h2>
      <button type="button" onClick={() => setLocale(locale === "en" ? "sw" : "en")}>{t.charts.language}</button>
    </header>
    <div className={styles.panel}>
      <div className={styles.presets} role="group" aria-label={t.ranges.label}>
        {presets.map(preset => <button key={preset} type="button" aria-pressed={range.preset === preset}
          onClick={() => choose(parseOverviewRange({ range: preset }, instant))}>{t.ranges[preset]}</button>)}
        <button type="button" aria-pressed={range.preset === "custom"} onClick={() => {
          setRange({ ...range, preset: "custom" });
          start.current?.focus();
        }}>{t.ranges.custom}</button>
      </div>
      <TrimRange history={history} value={range} locale={locale} startRef={start}
        onChange={span => choose(parseOverviewRange({ from: span.start, to: span.end }, instant))}/>
    </div>
    <div className={styles.layout}>
      <div className={styles.panel}>
        <div className={styles.row}>
          <h3>{t.trend.title}</h3>
          <button type="button" role="switch" aria-checked={range.compare}
            onClick={() => setRange({ ...range, compare: !range.compare })}>{t.ranges.compare}</button>
        </div>
        <div className={styles.choices} role="group" aria-label={t.trend.choose}>
          {current.series.map(({ metric: key }) => <button key={key} type="button"
            aria-pressed={metric === key} onClick={() => setMetric(key)}>{key === "revenue" ? t.trendRevenue : t[key]}</button>)}
        </div>
        <DailyBars {...common} metric={metric}/>
      </div>
      <div className={styles.panel}>
        <h3>{t.pipeline.title}</h3>
        <div>{t.pipeline.preparing} · 3 / 12<PipelineMeter stage="preparing" count={3} total={12} locale={locale}/></div>
        <div>{t.pipeline.completed} · 17 / 20<PipelineMeter stage="completed" count={17} total={20} locale={locale}/></div>
        <h3>{t.sellers.title}</h3>
        <div>{t.sellers.units} · 9<SellerMeter seller={{ units: 9, share_pct: 37.5 }} ranking="units" locale={locale}/></div>
        <h3>{t.operations.watch}</h3>
        <StockMeter stock={{ days_of_cover: 5, available: 9 }} locale={locale}/>
        <StockMeter stock={{ days_of_cover: 0, available: 0 }} locale={locale}/>
      </div>
    </div>
    <div className={styles.minis}>
      {current.series.map(series => <div className={styles.panel} key={series.metric}>
        <h3>{t[series.metric]}</h3>
        <strong className={styles.total}><RollingNumber value={series.total} empty={t.noCost}
          format={series.metric === "orders" ? undefined : formatTsh}/></strong>
        <KpiMiniLine {...common} metric={series.metric}/>
      </div>)}
    </div>
  </section>;
}
