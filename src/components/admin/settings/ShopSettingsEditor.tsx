"use client";

import { useAdminToast } from "../motion/Toast";
import { NoticeSlot } from "./motion-parts";
import { useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { parseReservationMinutes } from "@/lib/admin/reservation-input";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, Field, SaveState, SectionTitle, inputClass } from "@/components/admin/ui";
import { Icon } from "@/components/ui/Icon";
import { can, type Role } from "@/lib/admin/permissions";
import { platforms } from "@/lib/socials";
import { LogoUploader } from "./LogoUploader";
import { saveBusinessAction, saveSocialLinks } from "@/lib/admin/owner-actions";
import type { BusinessSettings, ReservationSettings } from "@/lib/admin/settings";
import { useAdminCopy } from "@/components/admin/AdminLocale";
import { fill } from "@/lib/i18n";

/**
 * The shop's own details, and how long an unconfirmed order may hold stock.
 *
 * NOTHING HERE IS PREFILLED. Every contact field starts empty and is shown as
 * "Not set yet", because a plausible-looking placeholder phone number is worse
 * than a visibly missing one: the missing one gets fixed before launch, and the
 * plausible one gets discovered by a customer who could not reach anybody.
 *
 * The two reservation times are equally deliberate: they are blank because
 * nobody has decided them, and blank means nothing expires. A default here
 * would be this screen inventing a business rule.
 */
export function ShopSettingsEditor({
  updatedAt,
  business,
  reservation,
  gaps,
  role,
}: {
  updatedAt?: string;
  business: BusinessSettings;
  reservation: ReservationSettings;
  gaps: string[];
  role: Role;
}) {
  const { toast, copy } = useAdminToast();
  const dict = useAdminCopy();
  const t = dict.admin.settings;
  // The checklist keeps its English record (launchGaps); what is shown follows the admin's language.
  const gapLabels: Record<string, string> = {
    "WhatsApp number": t.whatsapp, "Phone number": t.phone, "Email address": t.email,
    "Shop address": t.address, Logo: t.logo, "How long an unconfirmed order holds stock": t.holdGap,
  };
  const router = useRouter();
  const version = useRef(updatedAt);
  const [pending, startTransition] = useTransition();
  const [draft, setDraft] = useState(business);
  const [warningInput, setWarningInput] = useState(reservation.warningMinutes === null ? "" : String(reservation.warningMinutes));
  const [expiryInput, setExpiryInput] = useState(reservation.expiryMinutes === null ? "" : String(reservation.expiryMinutes));
  const inFlight = useRef(false);
  const warning = parseReservationMinutes(warningInput);
  const expiry = parseReservationMinutes(expiryInput);
  const times = { warningMinutes: warning.ok ? warning.value : reservation.warningMinutes, expiryMinutes: expiry.ok ? expiry.value : reservation.expiryMinutes };
  const [save, setSave] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const [problem, setProblem] = useState<string | null>(null);
  // The minutes check fails while the person is typing halfway down the page, so its
  // message opens under the two minute fields instead of at the top, offscreen.
  const [timesInvalid, setTimesInvalid] = useState(false);

  const [savingLinks, setSavingLinks] = useState(false);
  const mayEdit = can(role, "settings.manage");

  const socialButton = useRef<HTMLButtonElement>(null);
  const retry = useRef(submit);
  const dismissError = useRef<(() => void) | null>(null);
  // A toast can outlive an edit. Retry the latest draft and version.
  useLayoutEffect(() => { retry.current = submit; });
  useEffect(() => () => dismissError.current?.(), []);

  function submit(social = false) {
    if (inFlight.current) return;
    dismissError.current?.();
    dismissError.current = null;
    setSavingLinks(social);
    function fail(message: string) {
      setSave("failed");
      setProblem(message);
      dismissError.current = toast({
        message,
        error: true,
        retry: () => {
          if (social) socialButton.current?.focus({ preventScroll: true });
          retry.current(social);
        },
      });
    }
    if (!social && (!warning.ok || !expiry.ok)) {
      setSave("failed");
      setTimesInvalid(true);
      setProblem(t.timesInvalid);
      return;
    }
    setTimesInvalid(false);
    inFlight.current = true;
    setSave("saving");
    setProblem(null);
    startTransition(async () => {
      let result;
      try {
        result = social ? await saveSocialLinks(draft.socials ?? {}, version.current)
          : await saveBusinessAction(draft, times, version.current);
      } catch {
        fail(dict.adminProduct.saveFailed);
        return;
      } finally { inFlight.current = false; }
      if (result.ok) {
        version.current = result.updatedAt;
        setSave("saved");
        toast({ message: copy.saved });
        router.refresh();
        window.setTimeout(() => setSave(current => current === "saved" ? "idle" : current), 3000);
      } else {
        fail(result.message);
      }
    });
  }


  return (
    <>
      {gaps.length > 0 && (
        <Card className="mb-5 border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-bold text-amber-900">
            {fill(gaps.length === 1 ? t.gapsOne : t.gapsMany, { count: gaps.length })}
          </p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {gaps.map((gap) => (
              <li key={gap}>
                <Badge tone="warn">{gapLabels[gap] ?? gap}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <NoticeSlot message={!savingLinks && !timesInvalid ? problem : null} gap="pb-4"/>

      <SectionTitle action={<SaveState state={savingLinks ? "idle" : save} />}>{t.reach}</SectionTitle>
      <Card className="mb-5 space-y-4 p-4">
        <Field
          label={t.whatsapp}
          hint={draft.whatsappE164 ? t.whatsappHint : t.whatsappMissing}
        >
          <input
            value={draft.whatsappE164 ?? ""}
            onChange={(event) => setDraft({ ...draft, whatsappE164: event.target.value })}
            onBlur={() => submit()}
            disabled={!mayEdit || pending}
            inputMode="tel"
            placeholder="+255712345678"
            className={inputClass}
          />
        </Field>

        <Field
          label={t.phone}
          hint={draft.phoneE164 ? t.phoneHint : t.notSet}
        >
          <input
            value={draft.phoneE164 ?? ""}
            onChange={(event) => setDraft({ ...draft, phoneE164: event.target.value })}
            onBlur={() => submit()}
            disabled={!mayEdit || pending}
            inputMode="tel"
            placeholder="+255712345678"
            className={inputClass}
          />
        </Field>

        <Field label={t.email} hint={draft.contactEmail ? undefined : t.notSet}>
          <input
            value={draft.contactEmail ?? ""}
            onChange={(event) => setDraft({ ...draft, contactEmail: event.target.value })}
            onBlur={() => submit()}
            disabled={!mayEdit || pending}
            type="email"
            inputMode="email"
            autoCapitalize="none"
            placeholder="hello@example.com"
            className={inputClass}
          />
        </Field>

        <Field label={t.address} hint={draft.addressLine ? undefined : t.notSet}>
          <input
            value={draft.addressLine ?? ""}
            onChange={(event) => setDraft({ ...draft, addressLine: event.target.value })}
            onBlur={() => submit()}
            disabled={!mayEdit || pending}
            placeholder={t.addressPlaceholder}
            className={inputClass}
          />
        </Field>

        <LogoUploader
          logoUrl={business.logoUrl ?? null}
          mayEdit={can(role, "settings.logo")}
          onVersion={(next) => { version.current = next; }}
        />
      </Card>

      <SectionTitle>{t.holdTitle}</SectionTitle>
      <Card className="mb-5 space-y-4 p-4">
        <p className="text-sm font-medium text-slate-600">
          {t.holdBody}
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label={t.warn}
            hint={times.warningMinutes === null ? t.warnOff : t.minutes}
          >
            <input
              value={warningInput}
              onChange={(event) => setWarningInput(event.target.value)}
              onBlur={() => submit()}
              disabled={!mayEdit || pending}
              inputMode="numeric"
              placeholder={t.notConfigured}
              className={`${inputClass} tabular-nums`}
            />
          </Field>

          <Field
            label={t.release}
            hint={times.expiryMinutes === null ? t.releaseOff : t.releaseHint}
          >
            <input
              value={expiryInput}
              onChange={(event) => setExpiryInput(event.target.value)}
              onBlur={() => submit()}
              disabled={!mayEdit || pending}
              inputMode="numeric"
              placeholder={t.notConfigured}
              className={`${inputClass} tabular-nums`}
            />
          </Field>
        </div>

        <NoticeSlot message={!savingLinks && timesInvalid ? problem : null} gap="pb-4"/>

        <p className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs font-medium text-slate-500">
          <Icon name="clock" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
          {times.expiryMinutes === null
            ? t.nothingExpires
            : fill(t.releasesAfter, { minutes: times.expiryMinutes })}
        </p>
      </Card>

      {can(role, "settings.socials") && <>
        <SectionTitle action={<SaveState state={savingLinks ? save : "idle"} />}>{t.socials}</SectionTitle>
        <Card className="mb-5 space-y-4 p-4">
          <p className="text-sm text-slate-500">{t.socialsHint}</p>
          {platforms.map(name => <Field key={name} label={name}>
            <input type="url" autoComplete="off" className={inputClass} disabled={pending}
              placeholder={"https://www." + name.toLowerCase() + ".com/"}
              value={draft.socials?.[name] ?? ""}
              onChange={e => {
                setSave("idle");
                setDraft({ ...draft, socials: { ...draft.socials, [name]: e.target.value } });
              }} />
          </Field>)}
          <NoticeSlot message={savingLinks ? problem : null} gap="pb-4"/>
          <Button ref={socialButton} variant="link" disabled={pending} busy={savingLinks && save === "saving"}
            state={!savingLinks ? "idle" : save === "saved" ? "done" : save === "failed" ? "failed" : "idle"}
            onClick={() => submit(true)}>{t.saveSocials}</Button>
        </Card>
      </>}
      {!mayEdit && (
        <Card className="p-4">
          <p className="text-sm font-medium text-slate-500">
            {t.ownerOnly}
          </p>
        </Card>
      )}
    </>
  );
}
