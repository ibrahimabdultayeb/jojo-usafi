"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Field, inputClass, SectionTitle } from "../ui";
import { appendCosts } from "@/lib/admin/cost-actions";
import { marginPercent, parseCost, type CostHistory, type CostResult } from "@/lib/admin/cost-prices";
import { formatTsh } from "@/lib/admin/format";
import { getDictionary, type Locale } from "@/lib/i18n";
import { useAdminToast } from "../motion/Toast";
import { Appear } from "../motion/Appear";
import { AnimatedRows } from "@/components/admin/motion/AnimatedRows";
import styles from "./productEditor.module.css";

export function CostEditor({ sku, selling, history, locale, embedded = false }: {
  sku: string; selling: number; history: CostHistory[]; locale: Locale; embedded?: boolean;
}) {
  const t = getDictionary(locale).adminCosts;
  const { toast } = useAdminToast();
  const router = useRouter();
  const [input, setInput] = useState("");
  const [note, setNote] = useState("");
  const [result, setResult] = useState<CostResult>();
  const [busy, start] = useTransition();
  const current = history[0]?.cost ?? null;
  const cost = parseCost(input);
  const margin = (amount: number | null) => {
    const value = marginPercent(selling, amount);
    return value === null ? "\u2014" : value.toFixed(1) + "%";
  };

  function save() {
    if (busy || cost === null || cost === current) return;
    setResult(undefined);
    start(async () => {
      try {
        const [status] = await appendCosts([{ sku, cost, current, note }]);
        setResult(status ?? "uncertain");
        toast({ message: t[status ?? "uncertain"], error: status !== "saved" });
        if (status === "saved") {
          setInput("");
          setNote("");
        }
        if (status === "stale" || status === "uncertain") router.refresh();
      } catch {
        setResult("uncertain");
        toast({ message: t.uncertain, error: true });
        router.refresh();
      }
    });
  }

  const body = <>
      <dl className="grid gap-4 sm:grid-cols-3">
        {[[t.current, current === null ? t.notSet : formatTsh(current)],
          [t.selling, formatTsh(selling)], [t.margin, margin(current)]].map(([label, value]) =>
          <div key={label} className="flex items-baseline justify-between gap-2 sm:block">
            <dt className="text-sm text-(--admin-muted)">{label}</dt>
            <dd className="text-lg font-semibold tabular-nums">{value}</dd>
          </div>)}
      </dl>
      <form className={`mt-4 grid items-end gap-4 ${embedded ? "sm:grid-cols-2" : "md:grid-cols-[1fr_1.6fr_auto]"}`}
        onSubmit={event => { event.preventDefault(); save(); }}>
        <Field label={t.next}>
          <input className={inputClass} inputMode="numeric" required disabled={busy}
            aria-invalid={!!input && cost === null} value={input}
            onChange={event => { setInput(event.target.value); setResult(undefined); }} />
        </Field>
        <Field label={t.note}>
          <input className={inputClass} value={note} disabled={busy}
            onChange={event => { setNote(event.target.value); setResult(undefined); }} />
        </Field>
        <Button type="submit" state={!result ? "idle" : result === "saved" ? "done" : "failed"} busy={busy} className={embedded ? "sm:col-span-2" : ""} disabled={cost === null || cost === current}>{t.save}</Button>
      </form>
      <div role="status" className="mt-2 text-sm text-(--admin-secondary)">
        <Appear show from="none" key={result ?? (!input ? "hint" : cost === null ? "invalid" : "estimate")}>
          {result ? t[result] : !input ? t.hint : cost === null ? t.invalid :
            cost === current ? t.unchanged : t.estimate + " " + margin(cost)}
        </Appear>
      </div>
  </>;
  const log = <>
      {!history.length && <p className="mt-2 text-sm text-(--admin-muted)">{t.none}</p>}
      <AnimatedRows as="ul" items={history} getKey={entry => entry.at + ":" + entry.cost} className="divide-y divide-(--admin-line)"
        rowClassName={() => "grid grid-cols-2 gap-1 py-3 text-sm sm:grid-cols-3"}>
        {entry => <>
          <time dateTime={entry.at} className="text-(--admin-secondary)">{new Date(entry.at).toLocaleString(
            locale === "sw" ? "sw-TZ" : "en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Dar_es_Salaam" }
          )}</time>
          <strong className="text-right tabular-nums sm:text-left">{formatTsh(entry.cost)}</strong>
          <span className="col-span-2 break-words sm:col-span-1">{entry.who ?? t.author}</span>
          {entry.note && <span className="col-span-full break-words text-(--admin-muted)">{entry.note}</span>}
        </>}
      </AnimatedRows>
  </>;

  /* Embedded in the Price card: the same cost form and history, without a second card around them. */
  if (embedded) return <div className={styles.costBox} lang={locale}>
    <h3 className={styles.label}>{t.title}</h3>
    {body}
    <details className={styles.costFold}>
      <summary>{t.history}</summary>
      {log}
    </details>
  </div>;

  return <section className="mb-5" lang={locale}>
    <SectionTitle>{t.title}</SectionTitle>
    <Card className="p-4 sm:p-5">
      {body}
      <h3 className="mt-5 border-t border-(--admin-line) pt-4 text-sm font-semibold">{t.history}</h3>
      {log}
    </Card>
  </section>;
}
