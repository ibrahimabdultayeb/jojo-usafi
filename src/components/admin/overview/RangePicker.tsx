"use client";

import { Collapse } from "../motion/Collapse";
import { GlideIndicator } from "../motion/GlideIndicator";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { journeyHref } from "@/lib/admin/journey";
import type { AnalyticsFilters } from "@/lib/admin/analytics";
import { overviewHref, presets, type OverviewRange } from "@/lib/admin/dashboard-range";
import type { Dictionary, Locale } from "@/lib/i18n";
import { Icon } from "@/components/ui/Icon";
import styles from "./overview.module.css";

export function RangePicker({ range, locale, filters, period, labels: t }: {
  range: OverviewRange;
  period: string;
  filters?: AnalyticsFilters;
  locale: Locale;
  labels: Dictionary["adminOverview"]["ranges"];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [choice, choose] = useOptimistic(range.preset);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const mobile = useRef<HTMLSelectElement>(null);

  function close() {
    setEditing(false);
    setError(false);
    (trigger.current?.offsetWidth ? trigger : mobile).current?.focus();
  }

  function navigate(changes: Partial<OverviewRange>) {
    if (editing) close();
    const next = { ...range, ...changes };
    startTransition(() => {
      choose(next.preset);
      router.push(filters ? journeyHref(next, locale, filters) : overviewHref(next, locale), { scroll: false });
    });
  }

  function select(preset: OverviewRange["preset"]) {
    if (pending) return;
    if (preset === "custom") {
      setEditing(!editing);
      setError(false);
    } else navigate({ preset });
  }

  return <div className={styles.controls} aria-busy={pending} onKeyDown={event => {
    if (event.key === "Escape" && editing) close();
  }}>
    <div role="group" aria-label={t.label} className={styles.presets}>
      <GlideIndicator active={choice} selector='[aria-pressed="true"]'/>
      {([...presets, "custom"] as const).map(preset =>
        <button type="button" key={preset} aria-disabled={pending}
          ref={preset === "custom" ? trigger : undefined}
          aria-pressed={choice === preset}
          aria-expanded={preset === "custom" ? editing : undefined}
          onClick={() => select(preset)}>
          {t[preset]}{preset === "custom" && <Icon name="chevronDown" width={14} height={14}/>}
        </button>)}
    </div>
    <div className={styles.compactRange}>
      <select ref={mobile} aria-label={t.label} aria-disabled={pending} value={editing ? "custom" : range.preset}
        onChange={e => select(e.target.value as OverviewRange["preset"])}>
        {([...presets, "custom"] as const).map(p => <option key={p} value={p}>{t[p]}</option>)}
      </select>
      {range.preset === "custom" && !editing &&
        <button type="button" onClick={() => select("custom")}>{t.from} {period}</button>}
    </div>
    <Collapse open={editing} className={styles.rangeFold}><form key={editing ? period : "closed"} className={styles.custom} onSubmit={event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const start = String(data.get("from"));
      const end = String(data.get("to"));
      if (end < start) return setError(true);
      navigate({ preset: "custom", start, end });
    }}>
      <label>{t.from}<input type="date" name="from" required min="1000-01-01" max="9999-12-30"
        defaultValue={range.start} onChange={() => setError(false)}/></label>
      <label>{t.to}<input type="date" name="to" required min="1000-01-01" max="9999-12-30"
        defaultValue={range.end} onChange={() => setError(false)}/></label>
      <button type="submit">{t.apply}</button>
      <button type="button" onClick={close}>{t.cancel}</button>
      {error && <p role="alert">{t.reversed}</p>}
    </form></Collapse>
    {range.invalid && <p role="status">{t.invalid}</p>}
    <button className={styles.compare} type="button" role="switch" aria-checked={range.compare}
      aria-disabled={pending} onClick={() => !pending && navigate({ compare: !range.compare })}>
      <span aria-hidden="true"/>{t.compare}
    </button>
  </div>;
}
