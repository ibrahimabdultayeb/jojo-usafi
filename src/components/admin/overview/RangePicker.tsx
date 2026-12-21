"use client";

import { Collapse } from "../motion/Collapse";
import { Segment } from "../kit/Segment";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { journeyHref, type JourneyState } from "@/lib/admin/journey";
import { overviewHref, presets, type OverviewRange } from "@/lib/admin/dashboard-range";
import type { Dictionary, Locale } from "@/lib/i18n";
import { Icon } from "@/components/ui/Icon";
import styles from "./overview.module.css";

export function RangePicker({ range, locale, filters, period, labels: t }: {
  range: OverviewRange;
  period: string;
  /** Website Journey's filters (and its "Split by" choice), kept when the range changes. */
  filters?: JourneyState;
  locale: Locale;
  labels: Dictionary["adminOverview"]["ranges"];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [choice, choose] = useOptimistic(range.preset);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState(false);
  const controls = useRef<HTMLDivElement>(null);

  function close() {
    setEditing(false);
    setError(false);
    controls.current?.querySelector<HTMLButtonElement>('[role="radio"][aria-checked="true"]')?.focus();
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

  return <div ref={controls} className={styles.controls} aria-busy={pending} onKeyDown={event => {
    if (event.key === "Escape" && editing) close();
  }}>
    <Segment label={t.label} pending={pending} value={editing ? "custom" : choice}
      items={([...presets, "custom"] as const).map(value => ({ value, label: value === "custom"
        ? <>{t.custom}<Icon name="chevronDown" width={14} height={14}/></> : t[value] }))}
      onChange={select} onReselect={select}/>
    {range.preset === "custom" && !editing && <button className={styles.editRange}
      type="button" onClick={() => select("custom")}>{t.from} {period}</button>}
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
