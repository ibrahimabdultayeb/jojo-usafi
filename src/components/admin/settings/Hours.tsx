"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { saveOpeningHours } from "@/app/(admin)/admin/more/settings/hours-actions";
import { hoursSchema, type Hours } from "@/lib/admin/order-speed";
import { useAdminCopy, useAdminLocale } from "../AdminLocale";
import { useAdminToast } from "../motion/Toast";
import { Sheet, Button } from "../ui";
import styles from "./StoreSettings.module.css";
import css from "./hours.module.css";

export function OpeningHours({ hours, editable, disabled, version, onVersion }: {
  hours: Hours | null; editable: boolean; disabled: boolean;
  version: () => string | undefined; onVersion: (v: string) => void;
}) {
  const { adminSpeed: t, adminGoals } = useAdminCopy();
  const locale = useAdminLocale();
  const { toast } = useAdminToast();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Hours>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const day = (i: number, short = false) => new Date(Date.UTC(2026, 0, 5 + i))
    .toLocaleDateString(locale === "sw" ? "sw-TZ" : "en-GB", { weekday: short ? "short" : "long", timeZone: "UTC" });

  function update(i: number, slot: Hours[number]) {
    setDraft(prev => prev.map((pair, index) => index === i ? slot : pair));
    setError("");
  }

  async function save() {
    if (lock.current) return;
    const stamp = version();
    if (!stamp) return setError(t.conflict);
    if (!hoursSchema.safeParse(draft).success) return setError(t.invalid);
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await saveOpeningHours(draft, stamp);
      if (result.updatedAt) {
        onVersion(result.updatedAt);
        setOpen(false);
        toast({ message: t.saved });
        router.refresh();
      } else {
        setError(result.error ?? (result.invalid ? t.invalid : result.conflict ? t.conflict : t.saveFailed));
      }
    } catch {
      setError(t.saveFailed);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  const ranges: { first: number; last: number; text: string }[] = [];
  hours?.forEach((slot, i) => {
    const text = slot ? slot.join(" – ") : t.closed;
    const last = ranges.at(-1);
    if (last?.text === text) last.last = i;
    else ranges.push({ first: i, last: i, text });
  });
  return <section className={styles.card} id="opening-hours" aria-labelledby="hours-title">
    <div className={css.top}>
      <h2 id="hours-title">{t.hours}</h2>
      {hours && editable && <Button disabled={disabled} variant="quiet" onClick={() => {
        setDraft(hours); setError(""); setOpen(true);
      }}>{t.edit}</Button>}
    </div>
    <p className={styles.lead}>{t.note}</p>
    {hours ? <dl>{ranges.map(({ first, last, text }) => <div className={css.pair} key={first}>
      <dt>{day(first)}{first !== last && " – " + day(last)}</dt><dd>{text}</dd>
    </div>)}</dl> : <p role="alert">{t.missing} <a href="">{adminGoals.retry}</a></p>}
    <Sheet title={t.hours} open={open} busy={busy} onClose={() => setOpen(false)}>
      <form className={css.form} onSubmit={e => { e.preventDefault(); void save(); }} data-hours-editor>
        <div className={css.row} aria-hidden><span>{t.day}</span><span>{t.from}</span><span>{t.to}</span></div>
        {draft.map((slot, i) => <div className={css.row} key={i}>
          <label><input type="checkbox" disabled={busy} checked={!!slot} aria-label={day(i) + " · " + t.open}
            onChange={() => update(i, slot ? null : hours?.[i] ?? hours?.find(Boolean) ?? null)}/>
            {day(i,true)}</label>
          {slot ? slot.map((time,j) => <input type="time" disabled={busy} key={j} value={time}
            aria-label={day(i) + " · " + (j ? t.to : t.from)}
            onChange={e => update(i, j ? [slot[0],e.target.value] : [e.target.value,slot[1]])}/>)
            : <span className={css.closed}>{t.closed}</span>}
        </div>)}
        <div className={css.hint} role="status" data-error={!!error}>{error || t.next}</div>
        <Button type="submit" variant="accent" busy={busy}>{error === t.saveFailed ? adminGoals.retry : t.save}</Button>
      </form>
    </Sheet>
  </section>;
}
