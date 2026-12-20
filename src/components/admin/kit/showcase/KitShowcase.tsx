"use client";

/**
 * /admin/kit — every W2-KIT-A piece in every state, for review and screenshots.
 * Sample copy lives here on purpose (it is not product text); real pages pass
 * EN/SW strings from the dictionaries.
 */
import { useEffect, useRef, useState } from "react";
import { formatTsh } from "@/lib/admin/format";
import { Counter } from "../Counter";
import { StatTile, type StatTileProps } from "../StatTile";
import { StatusChip, StatusMark, type StatusGlyph, type StatusTone } from "../StatusMark";
import { SquishSwitch } from "../SquishSwitch";
import "./kit-showcase.css";

const headline = (n: number) => formatTsh(n, "headline");
const whole = (n: number) => n.toLocaleString("en-TZ");
const percent = (n: number) => n.toLocaleString("en-TZ", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "%";

function Spark({ points }: { points: number[] }) {
  const max = Math.max(...points), min = Math.min(...points);
  const d = points.map((p, i) => `${(i / (points.length - 1)) * 100},${24 - ((p - min) / (max - min || 1)) * 20}`).join(" ");
  return <svg className="kit-spark" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true">
    <polyline points={d} fill="none" stroke="currentColor" strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round"/>
  </svg>;
}

/** The Overview "At a glance" row: same five figures, same footnotes, 7 days and 30 days. */
const GLANCE: Record<"7" | "30", StatTileProps[]> = {
  "7": [
    { label: "Revenue collected", hint: "Money received in the period, by payment date.", hintLabel: "About Revenue collected",
      value: 6026130, format: headline, prefix: "TSh", emptyLabel: "No data yet",
      change: { direction: "down", label: "9.6%", srLabel: "Down 9.6% on the previous 7 days" },
      sparkline: <Spark points={[3, 9, 6, 12, 8, 17, 11]}/>, footnote: "Previous · TSh 6,667,200" },
    { label: "Completed orders", value: 20, format: whole,
      change: { direction: "down", label: "4.8%", srLabel: "Down 4.8% on the previous 7 days" }, footnote: "Previous · 21" },
    { label: "Average order value", value: 279797, format: whole, prefix: "TSh",
      change: { direction: "down", label: "10.7%", srLabel: "Down 10.7% on the previous 7 days" }, footnote: "Previous · TSh 313,486" },
    { label: "Sessions", value: 3336, format: whole, sparkline: <Spark points={[420, 510, 380, 600, 470, 520, 436]}/>,
      footnote: "Previous · Not tracked yet" },
    { label: "Purchase conversion", hint: "Sessions that ended in an order.", hintLabel: "About Purchase conversion",
      value: 0.2, format: percent, footnote: "Sessions with orders · 6" },
  ],
  "30": [
    { label: "Revenue collected", hint: "Money received in the period, by payment date.", hintLabel: "About Revenue collected",
      value: 24400000, format: headline, prefix: "TSh", emptyLabel: "No data yet",
      change: { direction: "up", label: "12%", srLabel: "Up 12% on the previous 30 days" },
      sparkline: <Spark points={[8, 6, 11, 9, 14, 12, 18]}/>, footnote: "Previous · TSh 21,780,000" },
    { label: "Completed orders", value: 87, format: whole,
      change: { direction: "up", label: "8.8%", srLabel: "Up 8.8% on the previous 30 days" }, footnote: "Previous · 80" },
    { label: "Average order value", value: 280460, format: whole, prefix: "TSh",
      change: { direction: "flat", label: "0.4%", srLabel: "About the same as the previous 30 days" }, footnote: "Previous · TSh 279,350" },
    { label: "Sessions", value: 14210, format: whole, sparkline: <Spark points={[2900, 3400, 3100, 3800, 3600, 4100, 3336]}/>,
      footnote: "Previous · Not tracked yet" },
    { label: "Purchase conversion", hint: "Sessions that ended in an order.", hintLabel: "About Purchase conversion",
      value: 0.6, format: percent, footnote: "Sessions with orders · 85" },
  ],
};

const STATES: StatTileProps[] = [
  { label: "Loading", value: 0, loading: true, loadingLabel: "Loading" },
  { label: "No data yet", value: null, prefix: "TSh", emptyLabel: "No data yet", footnote: "Previous · —" },
  { label: "Wastani wa thamani ya agizo lililokamilika katika kipindi hiki", value: 279797, format: whole, prefix: "TSh",
    change: { direction: "up", label: "3.2%", srLabel: "Imepanda 3.2% ukilinganisha na kipindi kilichopita" },
    footnote: "Kipindi kilichopita · TSh 271,120 (kwa tarehe ya kukamilika)" },
  { label: "Positive change", value: 87, format: whole, change: { direction: "up", label: "8.8%", srLabel: "Up 8.8%" }, footnote: "Previous · 80" },
  { label: "Negative change", value: 20, format: whole, change: { direction: "down", label: "4.8%", srLabel: "Down 4.8%" }, footnote: "Previous · 21" },
  { label: "Failed deliveries (rise is bad)", value: 11, format: whole,
    change: { direction: "up", label: "37%", srLabel: "Up 37%, which is worse", invert: true }, footnote: "Previous · 8" },
  { label: "No change", value: 3, format: whole, change: { direction: "flat", label: "0%", srLabel: "No change" }, footnote: "Previous · 3" },
];

const TONES: { tone: StatusTone; text: string }[] = [
  { tone: "neutral", text: "New order" },
  { tone: "info", text: "Preparing" },
  { tone: "warning", text: "Awaiting confirmation" },
  { tone: "danger", text: "Delivery failed" },
  { tone: "success", text: "Completed" },
];
const GLYPHS: StatusGlyph[] = ["idle", "ring", "arc", "tick", "error"];
const CYCLE: { glyph: StatusGlyph; tone: StatusTone; text: string }[] = [
  { glyph: "idle", tone: "neutral", text: "Waiting to sync" },
  { glyph: "arc", tone: "info", text: "Syncing…" },
  { glyph: "tick", tone: "success", text: "Synced" },
  { glyph: "error", tone: "danger", text: "Sync failed" },
];

export function KitShowcase() {
  const [range, setRange] = useState<"7" | "30">("7");
  const [, setRenders] = useState(0);
  const [lone, setLone] = useState(1284);
  const [step, setStep] = useState(1);
  const [switches, setSwitches] = useState({ compare: true, promo: false, website: true, sw: false });
  const [pending, setPending] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  /** Simulates a save: the switch shows pending, then settles. */
  function save(key: keyof typeof switches, next: boolean) {
    setPending(key);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { setSwitches(s => ({ ...s, [key]: next })); setPending(null); }, 1200);
  }
  const current = CYCLE[step % CYCLE.length];

  return <div className="admin-kit kit-showcase" data-kit-showcase="">
    <section className="kit-showcase__section" aria-labelledby="kit-glance">
      <header>
        <div><h2 id="kit-glance">Stat tiles · At a glance</h2><p>Same data shape as the Overview row. Hover a tile (mouse) to see the edge light.</p></div>
        <div className="kit-showcase__row">
          <button type="button" className="kit-showcase__button" data-qa="kit-range" onClick={() => setRange(r => (r === "7" ? "30" : "7"))}>
            Show {range === "7" ? "30 days" : "7 days"}
          </button>
          <button type="button" className="kit-showcase__button" data-qa="kit-rerender" onClick={() => setRenders(n => n + 1)}>
            Re-render, same values
          </button>
        </div>
      </header>
      <div className="kit-stat-row" data-qa="kit-glance-row">
        {GLANCE[range].map(tile => <StatTile key={tile.label} {...tile}/>)}
      </div>
    </section>

    <section className="kit-showcase__section" aria-labelledby="kit-states">
      <header><div><h2 id="kit-states">Stat tile states</h2><p>Loading, no data (—), a long Swahili label, up, down, inverted and flat.</p></div></header>
      <div className="kit-stat-row">{STATES.map(tile => <StatTile key={tile.label} {...tile}/>)}</div>
    </section>

    <section className="kit-showcase__section" aria-labelledby="kit-counter">
      <header>
        <div><h2 id="kit-counter">Counter</h2><p>Digits roll to the new value; reduced motion shows it at once. Nothing is measured.</p></div>
        <div className="kit-showcase__row">
          <button type="button" className="kit-showcase__button" data-qa="kit-counter-up" onClick={() => setLone(v => v + 1379)}>Add 1,379</button>
          <button type="button" className="kit-showcase__button" onClick={() => setLone(v => Math.max(0, v - 1379))}>Take away 1,379</button>
        </div>
      </header>
      <div className="kit-showcase__row">
        <span className="kit-showcase__figure" style={{ fontSize: 34 }} data-qa="kit-counter"><Counter value={lone}/></span>
        <span className="kit-showcase__figure" style={{ fontSize: 22 }}>TSh <Counter value={lone * 250} srPrefix="TSh"/></span>
        <span className="kit-showcase__figure" style={{ fontSize: 16 }}><Counter value={null} emptyLabel="No data yet"/></span>
      </div>
    </section>

    <section className="kit-showcase__section" aria-labelledby="kit-status">
      <header>
        <div><h2 id="kit-status">Status chips and glyphs</h2><p>The glyph is decorative; the words carry the status.</p></div>
        <button type="button" className="kit-showcase__button" data-qa="kit-status-next" onClick={() => setStep(s => s + 1)}>Next status</button>
      </header>
      <div className="kit-showcase__row">{TONES.map(t => <StatusChip key={t.tone} tone={t.tone}>{t.text}</StatusChip>)}</div>
      <div className="kit-showcase__row">
        {GLYPHS.map(g => <StatusChip key={g} tone="neutral" glyph={g}>Glyph: {g}</StatusChip>)}
        <StatusChip tone="info" glyph="arc" progress={0.4}>Uploading 40%</StatusChip>
      </div>
      <div className="kit-showcase__row">
        <StatusChip tone="warning">Inasubiri uthibitisho wa mteja kabla ya kuandaa agizo</StatusChip>
        <span role="status" data-qa="kit-status-live"><StatusChip tone={current.tone} glyph={current.glyph}>{current.text}</StatusChip></span>
        <span style={{ color: "var(--kit-accent)", display: "inline-flex", gap: 10 }}>{GLYPHS.map(g => <StatusMark key={g} glyph={g} size={22}/>)}</span>
      </div>
    </section>

    <section className="kit-showcase__section" aria-labelledby="kit-switch">
      <header><div><h2 id="kit-switch">Switches</h2><p>On, off, disabled and pending (a simulated 1.2 s save). Space or Enter toggles.</p></div></header>
      <div className="kit-showcase__grid">
        <SquishSwitch label="Compare with previous period" checked={switches.compare} pending={pending === "compare"} pendingLabel="Saving…"
          onCheckedChange={next => save("compare", next)} id="kit-switch-compare"/>
        <SquishSwitch label="Show the promotion band" description="Customers see it under the header once published."
          checked={switches.promo} pending={pending === "promo"} pendingLabel="Saving…" onCheckedChange={next => save("promo", next)}/>
        <SquishSwitch label="Disabled, off" checked={false} disabled onCheckedChange={() => {}}/>
        <SquishSwitch label="Disabled, on" checked disabled onCheckedChange={() => {}}/>
        <SquishSwitch label="Pending (always)" checked pending pendingLabel="Saving…" onCheckedChange={() => {}}/>
        <SquishSwitch label="Onyesha bidhaa hii kwenye tovuti kwa wateja wote" description="Inaonekana tu ikiwa ipo dukani na imeidhinishwa."
          checked={switches.sw} pending={pending === "sw"} pendingLabel="Inahifadhi…" onCheckedChange={next => save("sw", next)}/>
      </div>
    </section>

    {/* SLOT (W2-KIT-B): render <FeedbackShowcase /> from "./FeedbackShowcase" here once both kit branches are merged.
        Intentionally not imported in W2-KIT-A. */}
    <section className="kit-showcase__section" aria-labelledby="kit-feedback">
      <header><div><h2 id="kit-feedback">Feedback (Hold Button, Fuse Button, Swipe Toast)</h2></div></header>
      <p className="kit-showcase__slot">Reserved for FeedbackShowcase (W2-KIT-B).</p>
    </section>
  </div>;
}
