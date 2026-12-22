"use client";

import { useModalScrollLock } from "@/lib/a11y/use-modal-scroll-lock";
import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type CSSProperties, type HTMLAttributes, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "@/components/ui/LoadingLink";
import { Segment } from "@/components/admin/kit/Segment";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { PageHeader } from "@/components/admin/kit/PageHeader";
import { Button } from "@/components/admin/ui";
import { useAdminCopy } from "@/components/admin/AdminLocale";
import { useAdminToast } from "../motion/Toast";
import { fill } from "@/lib/i18n";
import { can, type Role } from "@/lib/admin/permissions";
import { platforms } from "@/lib/socials";
import { parseReservationMinutes } from "@/lib/admin/reservation-input";
import { saveBusinessAction, saveSocialLinks } from "@/lib/admin/owner-actions";
import type { BusinessSettings, ReservationSettings } from "@/lib/admin/settings";
import { LogoUploader } from "./LogoUploader";
import { DeviceCounting } from "./DeviceCounting";
import {
  businessArguments, changedFields, fieldForMessage, findProblems, leaveDestination, rebase, savePlan,
  shouldWarn, socialArguments, valuesFrom, type FieldKey, type Problem,
} from "./store-settings-model";
import type { Hours } from "@/lib/admin/order-speed";
import { OpeningHours } from "./Hours";
import styles from "./StoreSettings.module.css";

/**
 * Store Settings (ADMIN-UI W3, from docs/design/admin-mockups/settings.html).
 *
 * Today's fields only: contact details, the logo, the two order-holding times
 * and the social links. Nothing is prefilled: an empty field is shown as not
 * set, because a plausible placeholder phone number is worse than a visibly
 * missing one, and empty minutes mean nothing expires (no invented default).
 *
 * Changes wait in one Save bar. Save runs the existing server actions one
 * after the other, each with the version the previous one returned, and says
 * exactly what did and did not save. The logo keeps saving on its own.
 */

const TOTAL_NEEDED = 6; // launchGaps() can report six things.
const SECTION = { contact: "settings-contact", holding: "settings-holding", social: "settings-social", device: "settings-device" } as const;
const LOGO_ID = "settings-logo";
const fieldId = (key: FieldKey) => `settings-${key}`;
/** launchGaps() keeps English records; each points at what fills it. */
const GAP_TARGET: Record<string, string> = {
  "WhatsApp number": fieldId("whatsapp"), "Phone number": fieldId("phone"), "Email address": fieldId("email"),
  "Shop address": fieldId("address"), Logo: LOGO_ID, "How long an unconfirmed order holds stock": fieldId("expiry"),
};
const FIELD_GAP: Partial<Record<FieldKey, string>> = {
  whatsapp: "WhatsApp number", phone: "Phone number", email: "Email address", address: "Shop address",
  expiry: "How long an unconfirmed order holds stock",
};
const CONTACT_GAPS = ["WhatsApp number", "Phone number", "Email address", "Shop address", "Logo"];

function reveal(id: string, focus: boolean) {
  const target = document.getElementById(id);
  if (!target) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: focus ? "center" : "start" });
  if (focus) (target.matches("input, button, [tabindex]") ? target : target.querySelector<HTMLElement>("input, button"))?.focus({ preventScroll: true });
}

export function StoreSettings({ updatedAt, hours, business, reservation, gaps, role }: {
  hours?: Hours | null;
  updatedAt?: string;
  business: BusinessSettings;
  reservation: ReservationSettings;
  gaps: string[];
  role: Role;
}) {
  const dict = useAdminCopy();
  const t = dict.admin.settings;
  const router = useRouter();
  const { toast } = useAdminToast();
  const editable = { business: can(role, "settings.manage"), socials: can(role, "settings.socials") };

  const version = useRef(updatedAt);
  const [base, setBase] = useState(() => valuesFrom(business, reservation));
  const [draft, setDraft] = useState(() => valuesFrom(business, reservation));
  const [saving, setSaving] = useState(false);
  // `retry` is true only after the server refused or could not be reached.
  const [failure, setFailure] = useState<{ text: string; retry: boolean } | null>(null);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [leaveTo, setLeaveTo] = useState<string | null>(null);
  const inFlight = useRef(false);
  const leaving = useRef(false);
  const saveButton = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const changed = changedFields(base, draft);
  const dirty = shouldWarn(changed.length);
  const labels: Record<FieldKey, string> = {
    whatsapp: t.whatsapp, phone: t.phone, email: t.email, address: t.address, warning: t.warn, expiry: t.release,
    Instagram: "Instagram", Facebook: "Facebook", TikTok: "TikTok",
  };
  const gapLabels: Record<string, string> = {
    "WhatsApp number": t.whatsapp, "Phone number": t.phone, "Email address": t.email,
    "Shop address": t.address, Logo: t.logo, "How long an unconfirmed order holds stock": t.holdGap,
  };
  const problemText = (problem: Problem) => problem.code === "socialHttps"
    ? fill(t.socialHttps, { platform: problem.field }) : t[problem.code];

  /* ------------------------------------------------------------ editing */

  const update = (key: FieldKey) => (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setDraft(current => ({ ...current, [key]: value }));
    if (errors[key]) setErrors(current => { const next = { ...current }; delete next[key]; return next; });
  };

  // Leaving a changed field checks it straight away, with the same rules Save uses.
  function check(key: FieldKey) {
    if (!changed.includes(key)) return;
    const problem = findProblems(draft, editable).find(item => item.field === key);
    if (problem) setErrors(current => ({ ...current, [key]: problemText(problem) }));
  }

  function discard() {
    setDraft(base);
    setErrors({});
    setFailure(null);
  }

  /* --------------------------------------------------------------- saving */

  async function save() {
    if (inFlight.current || !dirty) return;
    const problems = findProblems(draft, editable);
    if (problems.length) {
      const next: Partial<Record<FieldKey, string>> = {};
      for (const problem of problems) next[problem.field] ??= problemText(problem);
      setErrors(next);
      setFailure({ text: t.checkFields, retry: false });
      reveal(fieldId(problems[0].field), true);
      return;
    }

    const plan = savePlan(changed, editable);
    const count = changed.length;
    const sent = draft;
    let businessSaved = false;
    inFlight.current = true;
    setSaving(true);
    setFailure(null);
    setErrors({});

    // A failure stays in the Save bar (announced there), with Retry as its main button.
    // No toast: on wide screens it would sit on top of the bar and cover Retry.
    const stop = (reason: string) => {
      const field = fieldForMessage(reason, t);
      if (field) setErrors({ [field]: reason });
      setFailure({ text: businessSaved ? fill(t.savedPart, { reason }) : fill(t.notSavedBar, { reason }), retry: true });
      // After the busy state clears, so the field or Retry can take focus.
      window.setTimeout(() => field ? reveal(fieldId(field), true) : saveButton.current?.focus(), 0);
    };

    try {
      if (plan.business) {
        const [shop, hold] = businessArguments(sent, business);
        const result = await saveBusinessAction(shop, hold, version.current);
        if (!result.ok) return stop(result.message);
        version.current = result.updatedAt ?? version.current;
        businessSaved = true;
        setBase(current => rebase(current, sent, "business"));
      }
      if (plan.socials) {
        const result = await saveSocialLinks(socialArguments(sent), version.current);
        if (!result.ok) return stop(result.message);
        version.current = result.updatedAt ?? version.current;
        setBase(current => rebase(current, sent, "socials"));
      }
    } catch {
      return stop(dict.adminProduct.saveFailed);
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
    toast({ message: fill(count === 1 ? t.savedOne : t.savedMany, { count }) });
    router.refresh();
  }

  /* --------------------------------------------------------- leave warning */

  useEffect(() => {
    if (!dirty) return;
    const unload = (event: BeforeUnloadEvent) => {
      if (leaving.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    // Capture on window runs before Next's link handler, so the route never starts.
    const click = (event: globalThis.MouseEvent) => {
      if (leaving.current) return;
      const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      const to = leaveDestination(event, anchor && {
        href: anchor.href, target: anchor.target, download: anchor.hasAttribute("download"),
      }, window.location.href);
      if (!to) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      setLeaveTo(to);
    };
    window.addEventListener("beforeunload", unload);
    window.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", unload);
      window.removeEventListener("click", click, true);
    };
  }, [dirty]);

  useModalScrollLock(dialog, !!leaveTo, stay);
  useLayoutEffect(() => {
    const box = dialog.current;
    if (leaveTo && box && !box.open) box.showModal();
  }, [leaveTo]);

  function stay() {
    dialog.current?.close();
    setLeaveTo(null);
  }

  function leave() {
    const to = leaveTo;
    if (!to) return;
    leaving.current = true;
    dialog.current?.close();
    setLeaveTo(null);
    const url = new URL(to);
    if (url.origin === window.location.origin && url.pathname !== window.location.pathname) router.push(url.pathname + url.search + url.hash);
    else window.location.assign(to);
  }

  /* ----------------------------------------------------- sections and spy */

  const sections = [
    { id: SECTION.contact, label: t.contactTitle, tab: t.tabContact, needed: gaps.filter(gap => CONTACT_GAPS.includes(gap)).length as number | null },
    { id: "opening-hours", label: dict.adminSpeed.hours, tab: dict.adminSpeed.tab, needed: null },
    { id: SECTION.holding, label: t.holdNav, tab: t.tabHolding, needed: gaps.includes("How long an unconfirmed order holds stock") ? 1 : 0 as number | null },
    ...(editable.socials ? [{ id: SECTION.social, label: t.socialNav, tab: t.tabSocial, needed: null as number | null }] : []),
    // Every role: it is this browser's own choice, saved at once and outside the Save bar.
    { id: SECTION.device, label: t.deviceNav, tab: t.tabDevice, needed: null as number | null },
  ];
  const sectionKey = sections.map(section => section.id).join("|");
  const [active, setActive] = useState<string>(SECTION.contact);
  const hold = useRef(0);

  useEffect(() => {
    const ids = sectionKey.split("|");
    const visible = new Map<string, boolean>();
    const pick = () => {
      if (Date.now() < hold.current) return;
      const root = document.documentElement;
      const scrolls = root.scrollHeight > window.innerHeight + 4;
      const atEnd = scrolls && window.scrollY > 0 && window.innerHeight + window.scrollY >= root.scrollHeight - 4;
      const id = atEnd ? ids.at(-1) : ids.find(candidate => visible.get(candidate));
      if (id) setActive(id);
    };
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) visible.set(entry.target.id, entry.isIntersecting);
      pick();
    }, { rootMargin: "-120px 0px -55% 0px" });
    for (const id of ids) { const section = document.getElementById(id); if (section) observer.observe(section); }
    window.addEventListener("scroll", pick, { passive: true });
    return () => { observer.disconnect(); window.removeEventListener("scroll", pick); };
  }, [sectionKey]);

  function jump(id: string) {
    setActive(id);
    hold.current = Date.now() + 800;
    reveal(id, false);
  }
  const jumpLink = (id: string, focus: boolean) => (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    if (focus) reveal(id, true); else jump(id);
  };

  /* -------------------------------------------------------------- fields */

  function textField(key: FieldKey, options: {
    hint?: string; width?: string; disabled: boolean; unit?: string;
    input: Pick<HTMLAttributes<HTMLInputElement>, "inputMode" | "autoCapitalize"> & { type?: string; placeholder?: string; autoComplete?: string };
  }) {
    const id = fieldId(key);
    const error = errors[key];
    const isChanged = changed.includes(key);
    const gap = FIELD_GAP[key];
    const needed = !!gap && gaps.includes(gap) && !draft[key].trim();
    const describedBy = [options.unit && `${id}-unit`, options.hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
    const input = <input id={id} className={`${styles.input} ${options.width ?? ""}`} value={draft[key]}
      onChange={update(key)} onBlur={() => check(key)} disabled={options.disabled} readOnly={saving}
      aria-invalid={error ? true : undefined} aria-describedby={describedBy} data-changed={isChanged || undefined}
      {...options.input} />;
    return <div className={styles.field} key={key}>
      <label className={styles.label} htmlFor={id}>
        {labels[key]}
        {needed && <span className={styles.tag}>{t.neededTag}</span>}
        {isChanged && <span className={styles.changed}>{t.changed}</span>}
      </label>
      {options.unit ? <div className={styles.unit}>{input}<span id={`${id}-unit`}>{options.unit}</span></div> : input}
      {options.hint && <p id={`${id}-hint`} className={styles.hint}>{options.hint}</p>}
      {error && <p id={`${id}-error`} className={styles.error} role="alert">{error}</p>}
    </div>;
  }

  const lockedContact = !editable.business;
  const tel = { inputMode: "tel" as const, type: "tel", placeholder: "+255712345678", autoComplete: "off" };
  const warning = parseReservationMinutes(draft.warning);
  const expiry = parseReservationMinutes(draft.expiry);
  const expiryShown = expiry.ok ? expiry.value : reservation.expiryMinutes;
  const doneCount = TOTAL_NEEDED - gaps.length;
  const firstGap = gaps.find(gap => GAP_TARGET[gap]);

  const progress = <div className={styles.progress} data-ready={gaps.length === 0 || undefined}>
    {gaps.length > 0
      ? <b>{fill(gaps.length === 1 ? t.gapsOne : t.gapsMany, { count: gaps.length })}</b>
      : <span>{t.progressReady}</span>}
    <span className={styles.bar} role="progressbar" aria-label={t.title} aria-valuemin={0} aria-valuemax={TOTAL_NEEDED}
      aria-valuenow={doneCount} aria-valuetext={fill(t.progress, { done: doneCount, total: TOTAL_NEEDED })}>
      <i style={{ "--done": `${(doneCount / TOTAL_NEEDED) * 100}%` } as CSSProperties} />
    </span>
    {firstGap && <a className={styles.next} href={`#${GAP_TARGET[firstGap]}`} onClick={jumpLink(GAP_TARGET[firstGap], true)}>
      {fill(t.progressNext, { item: gapLabels[firstGap] ?? firstGap })}<AdminIcon name="arrowRight" size={16} />
    </a>}
  </div>;

  return (
    <div className={`admin-kit ${styles.page}`}>
      <div className={styles.layout}>
        <div className={styles.head}>
          <PageHeader
            breadcrumb={<Link href="/admin/more"><AdminIcon name="arrowLeft" size={16} className="mr-2" />{dict.admin.common.more}</Link>}
            title={t.title}
            description={t.subtitle}
            actions={progress}
          />
        </div>

        <nav className={styles.sectionNav} aria-label={t.sectionsLabel}>
          <p className={styles.navTitle}>{t.onThisPage}</p>
          {sections.map(section => <a key={section.id} href={`#${section.id}`} aria-current={active === section.id ? "true" : undefined}
            onClick={jumpLink(section.id, false)}>
            <span>{section.label}</span>
            {section.needed ? <span className={styles.needed}>{fill(section.needed === 1 ? t.neededOne : t.neededCount, { count: section.needed })}</span>
              : section.needed === 0 ? <span className={styles.done} role="img" aria-label={t.sectionDone}><AdminIcon name="check" size={16} /></span> : null}
          </a>)}
        </nav>

        <div className={styles.form} data-admin-width="form" aria-busy={saving || undefined}>
          <div className={styles.segment}>
            <Segment label={t.sectionsLabel} value={active}
              items={sections.map(section => ({ value: section.id, label: section.tab }))}
              onChange={jump} onReselect={jump} />
          </div>

          {lockedContact && <p className={styles.readOnly}>{t.ownerOnly}</p>}

          <section className={styles.card} id={SECTION.contact} aria-labelledby={`${SECTION.contact}-title`}>
            <h2 id={`${SECTION.contact}-title`}>{t.contactTitle}</h2>
            <p className={styles.lead}>{t.contactBody}</p>
            {textField("whatsapp", { input: tel, width: styles.short, disabled: lockedContact, hint: draft.whatsapp.trim() ? t.whatsappHint : t.whatsappMissing })}
            {textField("phone", { input: tel, width: styles.short, disabled: lockedContact, hint: draft.phone.trim() ? t.phoneHint : t.notSet })}
            {textField("email", { input: { type: "email", inputMode: "email", autoCapitalize: "none", placeholder: "hello@example.com", autoComplete: "off" }, width: styles.medium, disabled: lockedContact, hint: draft.email.trim() ? undefined : t.notSet })}
            {textField("address", { input: { placeholder: t.addressPlaceholder, autoComplete: "off" }, disabled: lockedContact, hint: draft.address.trim() ? undefined : t.notSet })}
            <div className={`${styles.field} ${styles.logo}`} id={LOGO_ID} tabIndex={-1}>
              <LogoUploader logoUrl={business.logoUrl ?? null} mayEdit={can(role, "settings.logo")}
                onVersion={next => { version.current = next; }} />
            </div>
          </section>

          <OpeningHours hours={hours ?? null} editable={can(role, "settings.hours")} disabled={saving}
            version={() => version.current} onVersion={next => { version.current = next; }} />

          <section className={styles.card} id={SECTION.holding} aria-labelledby={`${SECTION.holding}-title`}>
            <h2 id={`${SECTION.holding}-title`}>{t.holdNav}</h2>
            <p className={styles.lead}>{t.holdBody}</p>
            <div className={styles.field}>
              <div className={styles.minutes}>
                {/* No placeholder: the hint under each box already says when it is not configured. */}
                {textField("warning", { input: { inputMode: "numeric", autoComplete: "off" }, unit: t.minutesUnit, disabled: lockedContact,
                  hint: warning.ok && warning.value === null ? t.warnOff : t.minutes })}
                {textField("expiry", { input: { inputMode: "numeric", autoComplete: "off" }, unit: t.minutesUnit, disabled: lockedContact,
                  hint: expiry.ok && expiry.value === null ? t.releaseOff : t.releaseHint })}
              </div>
              <p className={styles.note}><AdminIcon name="pending" />
                <span>{expiryShown === null ? t.nothingExpires : fill(t.releasesAfter, { minutes: expiryShown })}</span></p>
            </div>
          </section>

          {editable.socials && <section className={styles.card} id={SECTION.social} aria-labelledby={`${SECTION.social}-title`}>
            <h2 id={`${SECTION.social}-title`}>{t.socialNav}</h2>
            <p className={styles.lead}>{t.socialsHint}</p>
            <div className={styles.field}>
              <div className={styles.socials}>
                {platforms.map(platform => {
                  const id = fieldId(platform);
                  const error = errors[platform];
                  const isChanged = changed.includes(platform);
                  return <div key={platform} style={{ display: "contents" }}>
                    <label className={styles.label} htmlFor={id}>{platform}{isChanged && <span className={styles.changed}>{t.changed}</span>}</label>
                    <input id={id} className={styles.input} type="url" inputMode="url" autoComplete="off"
                      placeholder={`https://www.${platform.toLowerCase()}.com/`} value={draft[platform]}
                      onChange={update(platform)} onBlur={() => check(platform)} readOnly={saving}
                      aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined}
                      data-changed={isChanged || undefined} />
                    {error && <p id={`${id}-error`} className={styles.error} role="alert">{error}</p>}
                  </div>;
                })}
              </div>
            </div>
          </section>}

          <DeviceCounting id={SECTION.device} />

          {(dirty || saving) && <div className={styles.saveBar} role="region" aria-label={t.saveBar} data-failed={failure ? "" : undefined}>
            <span className={styles.dot} aria-hidden="true" />
            <p className={styles.summary}>
              {fill(changed.length === 1 ? t.unsavedOne : t.unsavedMany, { count: changed.length })}
              {failure
                ? <span className={styles.problem} role="alert">{failure.text}</span>
                : <span>{changed.map(key => labels[key]).join(" · ")}</span>}
            </p>
            <div className={styles.actions}>
              <Button variant="quiet" disabled={saving} onClick={discard}>{t.discard}</Button>
              <Button ref={saveButton} variant="accent" busy={saving} onClick={save}>{failure?.retry ? t.retry : t.saveChanges}</Button>
            </div>
          </div>}
        </div>
      </div>

      <dialog ref={dialog} className={styles.dialog} aria-labelledby="settings-leave-title" aria-describedby="settings-leave-body"
        onCancel={event => { event.preventDefault(); stay(); }}>
        <h2 id="settings-leave-title">{t.leaveTitle}</h2>
        <p id="settings-leave-body">{fill(changed.length === 1 ? t.leaveOne : t.leaveMany, { count: changed.length })}</p>
        {/* Stay comes first, so opening the dialog focuses the safe choice. */}
        <div className={styles.dialogActions}>
          <Button variant="accent" onClick={stay}>{t.leaveStay}</Button>
          <Button variant="danger" onClick={leave}>{t.leaveGo}</Button>
        </div>
      </dialog>
    </div>
  );
}
