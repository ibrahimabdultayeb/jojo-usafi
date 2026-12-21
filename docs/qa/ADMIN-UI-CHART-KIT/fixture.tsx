import { useState } from "react";
import { ChartsShowcase } from "@/components/admin/kit/showcase/ChartsShowcase";
import { TrimRange } from "@/components/admin/charts/TrimRange";
import { DailyBars } from "@/components/admin/charts/DailyBars";
import { KpiMiniLine } from "@/components/admin/charts/KpiMiniLine";
import { chartPeriod } from "@/components/admin/charts/period";
import theme from "@/components/admin/charts/theme.module.css";

// Fixed examples for partial and failed results. Nothing reads or writes a database.
const dates = Array.from({ length: 14 }, (_, i) => "2026-12-" + String(i + 1).padStart(2, "0"));
const rows = dates.map((day, i) => ({ day, orders: 0, gross_profit: i === 13 ? -1000 : null, revenue: 5000 }));
const history = chartPeriod(rows, { start: dates[0], days: 14 }, "order_staff");
const current = chartPeriod(rows.slice(7), { start: dates[7], days: 7 }, "owner");
const base = { today: dates[13], locale: "en", current, metric: "profit" } as const;
const initial = { start: dates[7], end: dates[13] };

export function Fixture({ cases }: { cases: boolean }) {
  const [range, change] = useState(initial);
  const [events, commit] = useState<(typeof initial)[]>([]);
  const [disabled, lock] = useState(false);
  if (!cases) return <ChartsShowcase/>;
  return <section className={theme.theme}>
    <TrimRange history={history} locale="en" value={range} disabled={disabled}
      onChange={change} onCommit={v => commit(es => [...es, v])}/>
    <output>{JSON.stringify(events)}</output>
    <button id="reset" onClick={() => change(initial)}>Preset</button>
    <button id="lock" onClick={() => lock(!disabled)}>Lock</button>
    <div id="partial"><DailyBars {...base} previous={null} retryHref="/retry"/></div>
    <div id="quiet"><DailyBars {...base} metric="orders"/></div>
    <div id="failed"><DailyBars {...base} current={null} retryHref="/retry"/></div>
    <div id="mini"><KpiMiniLine {...base}/></div>
  </section>;
}
