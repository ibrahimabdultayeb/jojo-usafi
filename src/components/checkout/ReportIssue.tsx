"use client";

import GlideSelect from "@/components/ui/GlideSelect";
import { useId, useState, type FormEvent } from "react";
import { useLocale } from "@/lib/i18n/client";
import { reportIssue } from "@/lib/commerce/report-issue";

const field = "mt-1 block min-h-12 w-full rounded-xl border border-slate-400 bg-white px-3 py-2 text-base font-medium text-slate-900 focus:outline-2 focus:outline-brand-700";

export function ReportIssue() {
  const { t } = useLocale();
  const copy = t.issue;
  const kindId = useId();
  const [kind, setKind] = useState("");
  const [state, setState] = useState<"idle" | "pending" | Awaited<ReturnType<typeof reportIssue>>>("idle");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "pending") return;
    const form = event.currentTarget;
    setState("pending");
    try {
      const result = await reportIssue(new FormData(form));
      if (result === "sent") { form.reset(); setKind(""); }
      setState(result);
    } catch {
      setState("failed");
    }
  }
  return <section id="report" className="scroll-target mt-7 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8 max-lg:mt-0! max-lg:border-0! max-lg:p-0! max-lg:pb-4! max-lg:shadow-none!">
    <h2 className="font-display text-xl font-bold text-slate-900 max-lg:hidden md:text-2xl">{copy.title}</h2>
    <p className="mt-2 text-sm leading-relaxed text-slate-700">{copy.help}</p>
    <form method="post" onSubmit={submit} className="mt-5 grid gap-4 text-sm font-bold text-slate-800">
      <fieldset disabled={state === "pending"} className="grid min-w-0 gap-4 sm:grid-cols-2">
        <label>{t.track.orderNumber}
          <input name="orderNumber" required maxLength={64} autoCapitalize="characters" className={field}/>
        </label>
        <label>{t.track.phone}
          <input name="phone" type="tel" autoComplete="tel" required maxLength={64} className={field}
            aria-invalid={state === "phone"} aria-describedby="issue-response"/>
        </label>
        <div className="sm:col-span-2">
          <label htmlFor={kindId}>{copy.kind}</label>
          <GlideSelect id={kindId} name="kind" ariaLabel={copy.kind} required disabled={state === "pending"}
            className="mt-1 w-full" size="lg" value={kind} onChange={setKind}
            options={[
              { value: "", label: copy.choose, disabled: true },
              ...(["damaged", "wrong_item", "missing_item", "other"] as const).map(value => ({ value, label: copy[value] })),
            ]}/>
        </div>
        <label className="sm:col-span-2">{copy.message}
          <textarea required name="message" maxLength={1000} rows={3} className={field}/>
        </label>
      </fieldset>
      <button type="submit" disabled={state === "pending"} className="storefront-action inline-flex items-center min-h-12 rounded-full bg-slate-900 px-6 text-white sm:justify-self-start">
        {state === "pending" ? copy.pending : copy.send}
      </button>
      <div id="issue-response" role="status" className={state === "sent" ? "text-green-800" : "text-red-800"}>
        {state === "phone" ? t.track.invalidPhone : state === "sent" || state === "invalid" || state === "failed" ? copy[state] : null}
      </div>
    </form>
  </section>;
}
