"use client";

import GlideSelect from "@/components/ui/GlideSelect";
import { useId, useRef, useState, type FormEvent } from "react";
import { saveGoal } from "@/app/(admin)/admin/more/analytics/progress/goal-actions";
import { PendingContent } from "@/components/ui/Loader";
import { useAdminCopy, useAdminLocale } from "@/components/admin/AdminLocale";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { Segment } from "@/components/admin/kit/Segment";
import { Sheet } from "@/components/admin/ui";
import { Crossfade } from "@/components/admin/charts/motion";
import { CURRENCY_LABEL } from "@/lib/admin/format";
import {
  goalSchema, isRate, metrics, nextStart, startOf, type Goal, type Metric, type Period, type Suggestions,
} from "@/lib/admin/goals-model";
import { fill } from "@/lib/i18n";
import { longDate } from "../format";
import { goalValue, monthLabel } from "./format";
import css from "./goals.module.css";

type Props = { goals: Goal[]; today: string; suggestions: Suggestions };
type Result = Awaited<ReturnType<typeof saveGoal>>;
const firstGoal = "2027-02-01";

function editorState({ goals, today }: Props, metric: Metric, period: Period, date?: string) {
  const current = startOf(today, period);
  const matches = goals.filter(g => g.metric === metric && g.period === period);
  const existing = matches.find(g => g.startsOn <= today) ?? matches[0];
  const startsOn = date ?? (existing ? (existing.startsOn <= today ? current : existing.startsOn)
    : current < firstGoal ? firstGoal : current);
  const dates = [...new Set([current, nextStart(current, period), firstGoal,
    ...matches.map(g => g.startsOn)])].filter(d => d >= current).sort();
  const saved = matches.find(g => g.startsOn === startsOn || (startsOn === current && g.startsOn <= today));
  return { metric, period, startsOn, dates, input: saved ? String(saved.target / (isRate(metric) ? 100 : 1)) : "" };
}

export function GoalForm(props: Props) {
  const { adminGoals: t, adminProgress: p } = useAdminCopy();
  const locale = useAdminLocale();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [draft, setDraft] = useState(() => editorState(props, "completedOrders", "month"));
  const input = useRef<HTMLInputElement>(null);
  const saving = useRef(false);
  const { metric, period, startsOn, dates } = draft;
  const rate = isRate(metric);
  const suggested = props.suggestions[metric][period];
  const unit = rate ? "%" : metric === "timeToConfirm" ? t.minutes : metric === "productSales" ? CURRENCY_LABEL : "";
  const feedback = busy || !result ? null : result === "invalid" && rate ? t.invalidRate : t[result];
  const change = (next: typeof draft) => { setDraft(next); setResult(null); };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current) return;
    if (result === "saved") { setOpen(false); return; }
    const raw = draft.input.trim().replace(",", ".");
    const target = rate ? Math.round(Number(raw) * 100) : Number(raw);
    const parsed = goalSchema.safeParse({ metric, period, startsOn, target });
    if (!parsed.success || !(rate ? /^\d+(\.\d{1,2})?$/ : /^\d+$/).test(raw)) {
      setResult("invalid");
      input.current?.focus();
      return;
    }
    saving.current = true;
    setBusy(true);
    try {
      setResult(await saveGoal(parsed.data));
    } catch {
      setResult("failed");
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return <>
    <button type="button" className="admin-link-button" aria-haspopup="dialog" aria-expanded={open}
      onClick={() => { change(editorState(props, "completedOrders", "month")); setOpen(true); }}>
      <AdminIcon name="plus" size={16}/>{t.set}
    </button>
    <Sheet title={t.set} open={open} busy={busy} onClose={() => setOpen(false)}>
      <form onSubmit={submit} className={css.form} aria-busy={busy} data-goal-editor>
        <div className={css.field}>
          <label htmlFor={id + "metric"}>{t.metric}</label>
          <GlideSelect id={id + "metric"} name="metric" ariaLabel={t.metric} value={metric} size="lg"
            options={metrics.map(value => ({ value, label: p.metrics[value] }))}
            onChange={value => change(editorState(props, value as Metric, period))}/>
        </div>
        <div className={css.cadence}>
          <span>{t.period}</span>
          <Segment<Period> label={t.period} value={period}
            items={[{ value: "month", label: t.month }, { value: "week", label: t.week }]}
            onChange={v => change(editorState(props, metric, v))}/>
        </div>
        <div className={css.field}>
          <label htmlFor={id + "startsOn"}>{t.starts}</label>
          <GlideSelect id={id + "startsOn"} name="startsOn" ariaLabel={t.starts} value={startsOn} size="lg"
            options={dates.map(value => ({ value, label: period === "month" ? monthLabel(value, locale) : longDate(locale)(value) }))}
            onChange={value => change(editorState(props, metric, period, value))}/>
        </div>
        <label>
          <span>{t.target}{unit && " · " + unit}</span>
          <input ref={input} name="target" inputMode={rate ? "decimal" : "numeric"} autoComplete="off"
            aria-invalid={result === "invalid"} aria-describedby="goal-feedback" value={draft.input}
            onChange={e => change({ ...draft, input: e.target.value })}/>
        </label>
        <div className={css.hint}>
          <Crossfade id={metric + period}>
            <span className={css.suggest}>
              <span><strong>{t.suggestion}</strong>
                <span>{suggested === null ? (period === "month" ? t.needMonths : t.needWeeks)
                  : metric === "timeToConfirm" ? t.faster : t.increase}</span>
              </span>
              {suggested !== null && <button type="button" onClick={() => {
                change({ ...draft, input: String(suggested / (rate ? 100 : 1)) });
                input.current?.focus();
              }}>{fill(t.use, { value: goalValue(metric, suggested, locale) })}</button>}
            </span>
          </Crossfade>
        </div>
        <div className={css.guidance}>
          <p aria-hidden={!!feedback}>{t.repeat}</p>
          <div id="goal-feedback" role="status" data-success={result === "saved"}>{feedback}</div>
        </div>
        <button className="admin-link-button" type="submit" aria-busy={busy} aria-disabled={busy}
          data-feedback="idle">
          <PendingContent pending={busy}>
            {result === "failed" ? t.retry : result === "saved" ? t.done : t.save}
          </PendingContent>
        </button>
      </form>
    </Sheet>
  </>;
}
