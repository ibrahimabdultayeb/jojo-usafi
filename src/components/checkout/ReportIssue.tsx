"use client";

import GlideSelect from "@/components/ui/GlideSelect";
import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useLocale } from "@/lib/i18n/client";
import { reportIssue } from "@/lib/commerce/report-issue";
import { AlertIcon } from "@/components/support/SupportParts";
import { firstIssueField, ISSUE_KINDS, issueFieldErrors, type IssueErrors, type IssueField } from "@/lib/commerce/report-fields";

const field = "sp-input mt-1 block min-h-12 w-full rounded-xl border border-slate-400 bg-white px-3 py-2 text-base font-medium text-slate-900 focus:outline-2 focus:outline-brand-700 aria-invalid:border-red-700";

/**
 * Report a problem with an order.
 *
 * Every problem is shown UNDER ITS OWN FIELD, in the page's language, and focus moves to the
 * first one (redesign, 23 Dec 2026). The form does its own checks (`report-fields.ts`, the
 * server's rules) with `noValidate`, so the browser's bubbles — in the BROWSER's language —
 * never appear. The server still checks, and a "phone" answer lands under the phone field.
 *
 * "What Went Wrong?" is the mockup's row of pills on phones and tablets, and today's dropdown
 * on laptops; both set the same value. Styles below 1024 px: views/support-pages.css.
 */
export function ReportIssue() {
  const { t } = useLocale();
  const copy = t.issue;
  const ids = { orderNumber: useId(), phone: useId(), kind: useId(), message: useId() };
  const errorId = (name: IssueField) => `${ids[name]}-error`;
  const form = useRef<HTMLFormElement>(null);
  const [kind, setKind] = useState("");
  const [errors, setErrors] = useState<IssueErrors>({});
  const [state, setState] = useState<"idle" | "pending" | "sent" | "invalid" | "failed">("idle");

  const message = (name: IssueField): string | null => {
    const problem = errors[name];
    if (!problem) return null;
    if (name === "phone") return problem === "phone" ? t.track.invalidPhone : copy.phoneRequired;
    return { orderNumber: copy.orderRequired, kind: copy.kindRequired, message: copy.messageRequired }[name];
  };
  /** Focus the field (on phones the pills, on laptops the dropdown), bringing it into view. */
  function focusField(name: IssueField) {
    requestAnimationFrame(() => {
      let target: HTMLElement | null = null;
      if (name === "kind") {
        const pills = form.current?.querySelectorAll<HTMLInputElement>("input[name=kind-choice]");
        const phone = window.matchMedia("(max-width: 1023.98px)").matches;
        target = phone ? ([...(pills ?? [])].find(pill => pill.checked) ?? pills?.[0] ?? null) : document.getElementById(ids.kind);
      } else target = document.getElementById(ids[name]);
      target?.focus({ preventScroll: true });
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      (target?.closest(".sp-field") ?? target)?.scrollIntoView({ block: "center", behavior: reduced ? "instant" : "smooth" });
    });
  }
  function clear(name: IssueField) {
    if (errors[name]) setErrors(current => ({ ...current, [name]: undefined }));
    if (state === "invalid" || state === "failed" || state === "sent") setState("idle");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "pending") return;
    const element = event.currentTarget;
    const data = new FormData(element);
    data.delete("kind-choice");
    data.set("kind", kind);
    const found = issueFieldErrors({
      orderNumber: String(data.get("orderNumber") ?? ""), phone: String(data.get("phone") ?? ""),
      kind, message: String(data.get("message") ?? ""),
    });
    const first = firstIssueField(found);
    setErrors(found);
    if (first) { setState("idle"); focusField(first); return; }
    setState("pending");
    try {
      const result = await reportIssue(data);
      if (result === "sent") { element.reset(); setKind(""); setState("sent"); return; }
      if (result === "phone") { setErrors({ phone: "phone" }); setState("idle"); focusField("phone"); return; }
      setState(result);
    } catch {
      setState("failed");
    }
  }

  // "What Went Wrong?" exists twice (pills on phones, dropdown on laptops; one is hidden), so its
  // message has one id per copy: `variant` keeps every id on the page unique.
  const described = (name: IssueField, variant = "") => (errors[name] ? errorId(name) + variant : undefined);
  const showMessage = (name: IssueField, variant = "") => {
    const text = message(name);
    return text ? <p id={errorId(name) + variant} className="sp-msg mt-1 font-semibold text-red-800"><AlertIcon className="lg:hidden" />{text}</p> : null;
  };
  const pending = state === "pending";

  return <section id="report" className="scroll-target lg:mt-7 lg:rounded-3xl lg:border lg:border-slate-200 lg:bg-white lg:p-8 lg:shadow-sm">
    <h2 className="font-display text-xl font-bold text-slate-900 max-lg:hidden md:text-2xl">{copy.title}</h2>
    <p className="sp-text sp-text-muted mt-2 text-sm leading-relaxed text-slate-700">{copy.help}</p>
    <form ref={form} method="post" noValidate onSubmit={submit} className="sp-form mt-5 grid gap-4 text-sm font-bold text-slate-800">
      <fieldset disabled={pending} className="sp-fields grid min-w-0 gap-4 sm:grid-cols-2">
        <Field id={ids.orderNumber} label={t.track.orderNumber}>
          <input id={ids.orderNumber} name="orderNumber" required maxLength={64} autoCapitalize="characters" autoComplete="off"
            placeholder={t.track.orderNumberPlaceholder} className={field}
            aria-invalid={!!errors.orderNumber || undefined} aria-describedby={described("orderNumber")} onInput={() => clear("orderNumber")} />
          {showMessage("orderNumber")}
        </Field>
        <Field id={ids.phone} label={t.track.phone}>
          <input id={ids.phone} name="phone" type="tel" inputMode="tel" autoComplete="tel" required maxLength={64}
            placeholder={t.track.phonePlaceholder} className={field}
            aria-invalid={!!errors.phone || undefined} aria-describedby={described("phone")} onInput={() => clear("phone")} />
          {showMessage("phone")}
        </Field>

        {/* Phones and tablets: the mockup's pills (native radios, arrow keys move between them). */}
        <div className="sp-field sm:col-span-2 lg:hidden">
          <span id={`${ids.kind}-legend`} className="sp-label">{copy.kind}</span>
          <div className="sp-pills" role="radiogroup" aria-labelledby={`${ids.kind}-legend`} aria-required="true"
            aria-invalid={!!errors.kind || undefined} aria-describedby={described("kind", "-pills")}
            data-invalid={errors.kind ? "" : undefined}>
            {ISSUE_KINDS.map(value => (
              <label key={value} className="sp-pill">
                <input type="radio" name="kind-choice" value={value} checked={kind === value}
                  onChange={() => { setKind(value); clear("kind"); }} />
                <span>{copy[value]}</span>
              </label>
            ))}
          </div>
          {showMessage("kind", "-pills")}
        </div>
        {/* Laptops: the dropdown, as before. */}
        <div className="sm:col-span-2 max-lg:hidden">
          <label htmlFor={ids.kind}>{copy.kind}</label>
          <GlideSelect id={ids.kind} ariaLabel={copy.kind} required disabled={pending}
            className="mt-1 w-full" size="lg" value={kind} onChange={value => { setKind(value); clear("kind"); }}
            aria-invalid={!!errors.kind} aria-describedby={described("kind")}
            options={[
              { value: "", label: copy.choose, disabled: true },
              ...ISSUE_KINDS.map(value => ({ value, label: copy[value] })),
            ]}/>
          {showMessage("kind")}
        </div>

        <Field id={ids.message} label={copy.message} wide>
          <textarea id={ids.message} required name="message" maxLength={1000} rows={3} className={field}
            aria-invalid={!!errors.message || undefined} aria-describedby={described("message")} onInput={() => clear("message")} />
          {showMessage("message")}
        </Field>
      </fieldset>
      <button type="submit" disabled={pending} className="sp-btn sp-btn-block storefront-action inline-flex items-center min-h-12 rounded-full bg-slate-900 px-6 text-white sm:justify-self-start">
        {pending ? copy.pending : copy.send}
      </button>
      <div id="issue-response" role="status">
        {state === "sent" && <p className="sp-done text-green-800">{copy.sent}</p>}
        {(state === "invalid" || state === "failed") && <p className="sp-msg text-red-800"><AlertIcon className="lg:hidden" />{copy[state]}</p>}
      </div>
    </form>
  </section>;
}

/** Label above its field (and its message under it); on laptops the same look as before. */
function Field({ id, label, wide = false, children }: { id: string; label: string; wide?: boolean; children: ReactNode }) {
  return <div className={`sp-field ${wide ? "sm:col-span-2" : ""}`}>
    <label htmlFor={id} className="sp-label">{label}</label>
    {children}
  </div>;
}
