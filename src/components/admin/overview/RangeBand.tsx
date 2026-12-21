"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { overviewHref, parseOverviewRange, presets, type OverviewRange } from "@/lib/admin/dashboard-range";
import { getDictionary, type Locale } from "@/lib/i18n";
import { Segment } from "../kit/Segment";
import { SquishSwitch } from "../kit/SquishSwitch";
import { TrimRange } from "../charts/TrimRange";
import type { ChartPeriod } from "../charts/period";
import type { DateSpan } from "../charts/range";
import styles from "./glance.module.css";

type Selection = Pick<OverviewRange, "preset" | "start" | "end" | "compare">;

// Only this band previews uncommitted dates. The figures retain their own confirmed period.
export function RangeBand({ range, history, locale, today }: {
  range: OverviewRange; history: ChartPeriod | null; locale: Locale; today: string;
}) {
  const { adminOverview: copy } = getDictionary(locale);
  const t = copy.ranges;
  const router = useRouter();
  const [pending, transition] = useTransition();
  const [optimistic, choose] = useOptimistic<Selection>(range);
  const [draft, setDraft] = useState<DateSpan>();
  const start = useRef<HTMLButtonElement>(null);
  const value = draft ?? optimistic;
  const ready = history?.dates.includes(value.start) && history.dates.includes(value.end);

  function navigate(next: Selection) {
    setDraft(undefined);
    if (overviewHref(next, locale) === overviewHref(range, locale)) return;
    transition(() => {
      choose(next);
      router.push(overviewHref(next, locale), { scroll: false });
    });
  }
  function preset(key: OverviewRange["preset"]) {
    if (pending) return;
    if (key === "custom") {
      start.current?.focus();
      return;
    }
    const next = parseOverviewRange({ range: key }, new Date(today + "T12:00:00+03:00"));
    navigate({ ...next, compare: range.compare });
  }
  return <div className={styles.band + " admin-kit"} aria-busy={pending}>
    <div className={styles.options}>
      <Segment label={t.label} value={draft ? "custom" : optimistic.preset} pending={pending}
        items={([...presets, "custom"] as const).map(key => ({ value: key, label: t[key] }))}
        onChange={preset} onReselect={preset}/>
      <SquishSwitch label={t.compare} checked={optimistic.compare} pending={pending}
        pendingLabel={copy.glance.updating} onCheckedChange={compare => navigate({ ...range, compare })}/>
    </div>
    <TrimRange history={history} locale={locale} startRef={start} value={ready ? value : range}
      retryHref={overviewHref(range, locale)}
      onChange={span => setDraft(span.start === range.start && span.end === range.end ? undefined : span)}
      onCommit={span => navigate({ ...range, ...span, preset: "custom" })}/>
    {range.invalid && <p role="status">{t.invalid}</p>}
    <span className="sr-only" role="status">{pending ? copy.glance.updating : ""}</span>
  </div>;
}
