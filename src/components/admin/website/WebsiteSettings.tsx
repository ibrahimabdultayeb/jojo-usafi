"use client";

import { AnimatedList } from "@/components/ui/AnimatedList";
import { Appear } from "../motion/Appear";
import { useAdminToast } from "../motion/Toast";
import { Flash, NoticeSlot, useFlash, useG2Copy } from "../settings/motion-parts";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, Field, SaveState, SectionTitle, Sheet, Toggle, inputClass } from "@/components/admin/ui";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { can, type Role } from "@/lib/admin/permissions";
import { discardWebsiteDraftAction, publishWebsiteAction, saveWebsiteDraftAction } from "@/lib/admin/website-actions";
import { changedColumns, columnLabel, contentToDraft } from "@/lib/admin/website-draft";
import type { WebsiteContent } from "@/lib/admin/settings";
import { useAdminCopy } from "@/components/admin/AdminLocale";
import { fill } from "@/lib/i18n";

/**
 * The words on the homepage, and which parts of it appear — as a DRAFT.
 *
 * Nothing typed here reaches customers. Edits save to a draft the storefront
 * cannot read; "Preview" opens the real homepage with the draft laid over it
 * (staff only, with a "Preview — not live" bar); "Publish" is the one explicit
 * step that makes it live, after a confirmation that lists what will change.
 *
 * Named slots, not a page builder — the same decision Build 04 made and the
 * reason this screen is still four cards rather than a canvas.
 *
 * Every customer-facing field is a pair: English and Kiswahili, side by side,
 * with the Kiswahili box saying plainly what happens if it is left empty. That
 * is better than a language tab, because an empty translation is invisible
 * behind a tab and obvious beside its English.
 */
/**
 * A pair of boxes for one piece of customer-facing copy.
 *
 * DEFINED HERE, AT MODULE SCOPE, AND THAT IS THE WHOLE POINT.
 *
 * It used to live inside `WebsiteSettings`. A component declared inside another
 * component is a NEW COMPONENT TYPE on every render, so React cannot match it
 * to the one before — it unmounts the old tree and mounts a fresh one. These
 * inputs are controlled, so every keystroke re-rendered the parent, remounted
 * the input, and took the cursor with it: an Owner could type one character at
 * a time, and the blur that saves never fired on the element they were typing in.
 *
 * It survived review because it looks tidy, and it survived local QA because
 * the screenshot gate photographs screens rather than typing into them. It was
 * found by a script trying to fill in the announcement on the deployment.
 */
const Pair = ({
  disabled,
  onSave,
  label,
  hint,
  en,
  sw,
  onEn,
  onSw,
  long,
  english,
  emptySw,
}: {
  disabled: boolean;
  onSave: () => void;
  label: string;
  hint?: string;
  en: string | null;
  sw: string | null;
  onEn: (value: string) => void;
  onSw: (value: string) => void;
  long?: boolean;
  /** "English" in the admin's language, and the hint for an empty Kiswahili box. */
  english: string;
  emptySw: string;
}) => (
  <div className="grid gap-3 sm:grid-cols-2">
    <Field label={`${label} — ${english}`} hint={hint}>
      {long ? (
        <textarea
          value={en ?? ""}
          onChange={(event) => onEn(event.target.value)}
          onBlur={onSave}
          disabled={disabled}
          rows={3}
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-base font-semibold focus:border-brand-500 focus:outline-none disabled:bg-slate-100"
        />
      ) : (
        <input
          value={en ?? ""}
          onChange={(event) => onEn(event.target.value)}
          onBlur={onSave}
          disabled={disabled}
          className={inputClass}
        />
      )}
    </Field>
    <Field
      label={`${label} — Kiswahili`}
      hint={(sw ?? "").trim() === "" ? emptySw : undefined}
    >
      {long ? (
        <textarea
          value={sw ?? ""}
          onChange={(event) => onSw(event.target.value)}
          onBlur={onSave}
          disabled={disabled}
          rows={3}
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-base font-semibold focus:border-brand-500 focus:outline-none disabled:bg-slate-100"
        />
      ) : (
        <input
          value={sw ?? ""}
          onChange={(event) => onSw(event.target.value)}
          onBlur={onSave}
          disabled={disabled}
          className={inputClass}
        />
      )}
    </Field>
  </div>
);

export function WebsiteSettings({
  content,
  draft = null,
  role,
}: {
  /** What is live right now. */
  content: WebsiteContent;
  /** The saved unpublished draft (already laid over `content`), if any. */
  draft?: { content: WebsiteContent; editedAt: string; editedBy: string | null } | null;
  role: Role;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const inFlight = useRef(false);
  const version = useRef<string | null>(draft?.editedAt ?? null);
  const [live, setLive] = useState<WebsiteContent>(content);
  const [edit, setEdit] = useState<WebsiteContent>(draft?.content ?? content);
  const [saved, setSaved] = useState<WebsiteContent>(draft?.content ?? content);
  const [hasDraft, setHasDraft] = useState(draft !== null);
  const [editedBy, setEditedBy] = useState<string | null>(draft?.editedBy ?? null);
  const [save, setSave] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const [problem, setProblem] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"publish" | "discard" | null>(null);
  const { toast } = useAdminToast();
  const copy = useG2Copy();
  const dict = useAdminCopy();
  const t = dict.admin.website;
  const pairCopy = { english: t.english, emptySw: t.emptySw };
  // The Publish… / Discard draft… trigger shows ✓ once its confirmed action lands;
  // the confirm button inside the sheet shows ✕ if the server refuses.
  const [outcome, setOutcome] = useState<{ action: "publish" | "discard"; state: "done" | "failed" } | null>(null);
  const [flashed, flash] = useFlash();

  const mayEdit = can(role, "website.manage");

  const changes = changedColumns(live, edit).map(column => t.columns[column as keyof typeof t.columns] ?? columnLabel(column));
  const unsaved = JSON.stringify(contentToDraft(edit)) !== JSON.stringify(contentToDraft(saved));
  const unpublished = hasDraft && changes.length > 0;

  const set = <K extends keyof WebsiteContent>(key: K, value: WebsiteContent[K]) =>
    setEdit((current) => ({ ...current, [key]: value }));

  function submit(next: WebsiteContent = edit) {
    if (inFlight.current) return;
    // Nothing differs from what is already saved (or live, with no draft yet).
    if (JSON.stringify(contentToDraft(next)) === JSON.stringify(contentToDraft(saved))) return;
    inFlight.current = true;
    setSave("saving");
    setProblem(null);
    startTransition(async () => {
      let result;
      const failed = (message: string) => {
        setSave("failed");
        setProblem(message);
        toast({ message, error: true, retry: () => submit(next) });
      };
      try { result = await saveWebsiteDraftAction(next, version.current); } catch {
        failed(t.draftFailed);
        return;
      } finally { inFlight.current = false; }
      if (result.ok) {
        version.current = result.version ?? null;
        setSaved(next);
        setHasDraft(true);
        setSave("saved");
        toast({ message: copy.draftSaved });
        router.refresh();
        window.setTimeout(() => setSave("idle"), 3000);
      } else {
        failed(result.message);
      }
    });
  }

  function runConfirmed() {
    const action = confirm;
    if (!action || inFlight.current) return;
    inFlight.current = true;
    setProblem(null);
    setOutcome(null);
    startTransition(async () => {
      let result;
      try {
        result = action === "publish"
          ? await publishWebsiteAction(version.current)
          : await discardWebsiteDraftAction(version.current);
      } catch {
        setProblem(t.notThrough);
        setOutcome({ action, state: "failed" });
        return;
      } finally { inFlight.current = false; }
      setConfirm(null);
      if (!result.ok) { setProblem(result.message); setOutcome({ action, state: "failed" }); return; }
      version.current = null;
      setHasDraft(false);
      setEditedBy(null);
      if (action === "publish") { setLive(edit); setSaved(edit); } else {
        // Every field the discard puts back glows briefly, so it is clear what changed.
        flash((Object.keys(live) as (keyof WebsiteContent)[]).filter(key => live[key] !== edit[key]));
        setEdit(live); setSaved(live);
      }
      setOutcome({ action, state: "done" });
      toast({ message: result.message });
      router.refresh();
    });
  }
  const triggerState = (action: "publish" | "discard") =>
    outcome?.action === action && outcome.state === "done" ? "done" : "idle";
  const confirmState = (action: "publish" | "discard") =>
    outcome?.action === action && outcome.state === "failed" ? "failed" : "idle";
  const glows = (...keys: (keyof WebsiteContent)[]) => keys.some(key => flashed.has(key));

  const previewBlocked = pending || unsaved;
  const previewLink = (lang: "en" | "sw", label: string) => (
    <a
      href={`/api/website-preview?mode=on&lang=${lang}`}
      target="_blank"
      rel="noreferrer"
      aria-disabled={previewBlocked || undefined}
      onClick={(event) => { if (previewBlocked) event.preventDefault(); }}
      className="admin-link-button g2-preview"
      style={previewBlocked ? { opacity: 0.4, pointerEvents: "none" } : undefined}
    >
      <AdminIcon name="arrowUpRight" />{label}
    </a>
  );

  return (
    <>
      <NoticeSlot message={problem} gap="pb-4"/>

      <SectionTitle>{t.publishing}</SectionTitle>
      <Card className="mb-5 space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {/* Keyed by state, so draft ↔ live cross-fades instead of swapping. */}
          {unpublished ? <Badge key="draft" className="g2-fade" tone="warn">{t.unpublished}</Badge>
            : <Badge key="live" className="g2-fade" tone="good">{t.live}</Badge>}
          {unpublished && editedBy && <span className="text-xs font-medium text-slate-500">{fill(t.lastEditedBy, { name: editedBy })}</span>}
        </div>
        <p className="text-sm font-medium text-slate-600">
          {unpublished
            ? fill(t.waitingLive, { changes: changes.join(", ") })
            : t.whatYouSee}
        </p>
        {mayEdit && (
          <div className="flex flex-wrap gap-2">
            {previewLink("en", t.previewEn)}
            {previewLink("sw", t.previewSw)}
            <Button variant="accent" icon="publish" disabled={!hasDraft || unsaved || pending} state={triggerState("publish")}
              onClick={() => { setOutcome(null); setConfirm("publish"); }}>{t.publishTrigger}</Button>
            <Button variant="secondary" disabled={!hasDraft || pending} state={triggerState("discard")}
              onClick={() => { setOutcome(null); setConfirm("discard"); }}>{t.discardTrigger}</Button>
          </div>
        )}
        <Appear show={mayEdit && previewBlocked} from="top">
          <p className="text-xs font-medium text-slate-500">{t.savingLast}</p>
        </Appear>
      </Card>

      <SectionTitle action={<SaveState state={save} />}>{t.stripTitle}</SectionTitle>
      <Card className="mb-5 space-y-4 p-4">
        <Flash on={glows("showAnnouncement")}><Toggle busy={pending}
          label={t.showStrip}
          hint={edit.showAnnouncement ? t.stripOn : t.hidden}
          checked={edit.showAnnouncement}
          disabled={!mayEdit || pending}
          onChange={(value) => {
            set("showAnnouncement", value);
            submit({ ...edit, showAnnouncement: value });
          }}
        /></Flash>
        <Flash on={glows("announcementEn", "announcementSw")}><Pair {...pairCopy}
          disabled={!mayEdit || pending}
          onSave={() => submit()}
          label={t.announcement}
          hint={t.announcementHint}
          en={edit.announcementEn}
          sw={edit.announcementSw}
          onEn={(value) => set("announcementEn", value)}
          onSw={(value) => set("announcementSw", value)}
        /></Flash>
      </Card>

      <SectionTitle>{t.topTitle}</SectionTitle>
      <Card className="mb-5 space-y-4 p-4">
        <Flash on={glows("heroHeadingEn", "heroHeadingSw")}><Pair {...pairCopy}
          disabled={!mayEdit || pending}
          onSave={() => submit()}
          label={t.headline}
          en={edit.heroHeadingEn}
          sw={edit.heroHeadingSw}
          onEn={(value) => set("heroHeadingEn", value)}
          onSw={(value) => set("heroHeadingSw", value)}
        /></Flash>
        <Flash on={glows("heroSubEn", "heroSubSw")}><Pair {...pairCopy}
          disabled={!mayEdit || pending}
          onSave={() => submit()}
          label={t.supporting}
          long
          en={edit.heroSubEn}
          sw={edit.heroSubSw}
          onEn={(value) => set("heroSubEn", value)}
          onSw={(value) => set("heroSubSw", value)}
        /></Flash>
        <Flash on={glows("heroCtaLabelEn", "heroCtaLabelSw")}><Pair {...pairCopy}
          disabled={!mayEdit || pending}
          onSave={() => submit()}
          label={t.buttonWords}
          en={edit.heroCtaLabelEn}
          sw={edit.heroCtaLabelSw}
          onEn={(value) => set("heroCtaLabelEn", value)}
          onSw={(value) => set("heroCtaLabelSw", value)}
        /></Flash>
        <Flash on={glows("heroCtaHref")}><Field label={t.buttonGoes} hint={t.buttonGoesHint}>
          <input
            value={edit.heroCtaHref ?? ""}
            onChange={(event) => set("heroCtaHref", event.target.value)}
            onBlur={() => submit()}
            disabled={!mayEdit || pending}
            className={inputClass}
            placeholder="/shop"
          />
        </Field></Flash>
      </Card>

      <SectionTitle>{t.promoTitle}</SectionTitle>
      <Card className="mb-5 space-y-4 p-4">
        <Flash on={glows("promoBannerVisible")}><Toggle busy={pending}
          label={t.showPromo}
          hint={
            !edit.promoBannerVisible
              ? t.hidden
              : (edit.promoBannerEn ?? "").trim() || (edit.promoBannerSw ?? "").trim()
                ? t.promoOn
                : t.promoEmpty
          }
          checked={edit.promoBannerVisible}
          disabled={!mayEdit || pending}
          onChange={(value) => {
            set("promoBannerVisible", value);
            submit({ ...edit, promoBannerVisible: value });
          }}
        /></Flash>
        <Flash on={glows("promoBannerEn", "promoBannerSw")}><Pair {...pairCopy}
          disabled={!mayEdit || pending}
          onSave={() => submit()}
          label={t.promotion}
          hint={t.promoHint}
          en={edit.promoBannerEn}
          sw={edit.promoBannerSw}
          onEn={(value) => set("promoBannerEn", value)}
          onSw={(value) => set("promoBannerSw", value)}
        /></Flash>
      </Card>

      <SectionTitle>{t.sectionsTitle}</SectionTitle>
      <Card className="mb-5 grid gap-2 p-4">
        {/*
          One switch per section the homepage actually draws, in page order.
          "Best sellers" and "Category product rows" are not here: no such sections
          exist, and a switch that changes nothing is worse than a missing one.
          Their columns stay unchanged in the full draft for any future sections.
        */}
        {(["showBrands", "showCategories", "showFeatured", "showHowItWorks", "showDeliveryBanner"] as const)
          .map(key => [key, t.sections[key].label, t.sections[key].hint] as const)
          .map(([key, label, hint]) => (
          <Flash key={key} on={glows(key)}><Toggle busy={pending}
            label={label}
            hint={hint}
            checked={edit[key]}
            disabled={!mayEdit || pending}
            onChange={(value) => {
              set(key, value);
              submit({ ...edit, [key]: value });
            }}
          /></Flash>
        ))}
      </Card>

      {!mayEdit && (
        <Card className="mb-5 p-4">
          <p className="text-sm font-medium text-slate-500">
            {t.ownerOnly}
          </p>
        </Card>
      )}

      <p className="flex items-start gap-2 rounded-xl bg-slate-100 p-3 text-xs font-medium text-slate-600">
        <AdminIcon name="info" className="mt-0.5 shrink-0 text-slate-400" size={16} />
        {t.note}
      </p>

      <Sheet
        open={confirm === "publish"}
        onClose={() => setConfirm(null)}
        title={t.publishTitle}
        busy={pending}
        error={confirm === "publish" ? problem : null}
      >
        <p className="text-sm font-medium text-slate-600">
          {t.publishBody}
        </p>
        <AnimatedList as="ul" className="mt-3 list-disc space-y-1 pl-5 text-sm font-semibold text-slate-800">
          {changes.length === 0 ? <li>{t.noVisible}</li> : changes.map((label) => <li key={label}>{label}</li>)}
        </AnimatedList>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirm(null)} disabled={pending}>{dict.admin.order.notYet}</Button>
          <Button variant="accent" onClick={runConfirmed} busy={pending} state={confirmState("publish")}>{t.publishNow}</Button>
        </div>
      </Sheet>

      <Sheet
        open={confirm === "discard"}
        onClose={() => setConfirm(null)}
        title={t.discardTitle}
        busy={pending}
        error={confirm === "discard" ? problem : null}
      >
        <p className="text-sm font-medium text-slate-600">
          {t.discardBody}
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirm(null)} disabled={pending}>{t.keepEditing}</Button>
          <Button variant="danger" onClick={runConfirmed} busy={pending} state={confirmState("discard")}>{t.discardNow}</Button>
        </div>
      </Sheet>
    </>
  );
}
