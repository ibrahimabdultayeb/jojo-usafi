"use client";

import { AdminNotice } from "../AdminState";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, Field, SaveState, SectionTitle, Sheet, Toggle, inputClass } from "@/components/admin/ui";
import { Icon } from "@/components/ui/Icon";
import { can, type Role } from "@/lib/admin/permissions";
import { discardWebsiteDraftAction, publishWebsiteAction, saveWebsiteDraftAction } from "@/lib/admin/website-actions";
import { changedFieldLabels, contentToDraft } from "@/lib/admin/website-draft";
import type { WebsiteContent } from "@/lib/admin/settings";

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
}) => (
  <div className="grid gap-3 sm:grid-cols-2">
    <Field label={`${label} — English`} hint={hint}>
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
      hint={(sw ?? "").trim() === "" ? "Empty, so the English is shown instead." : undefined}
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
  const [success, setSuccess] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"publish" | "discard" | null>(null);

  const mayEdit = can(role, "website.manage");

  const changes = changedFieldLabels(live, edit);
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
    setSuccess(null);
    startTransition(async () => {
      let result;
      try { result = await saveWebsiteDraftAction(next, version.current); } catch {
        setSave("failed");
        setProblem("Could not save the draft. Check your connection and try again.");
        return;
      } finally { inFlight.current = false; }
      if (result.ok) {
        version.current = result.version ?? null;
        setSaved(next);
        setHasDraft(true);
        setSave("saved");
        router.refresh();
        window.setTimeout(() => setSave("idle"), 3000);
      } else {
        setSave("failed");
        setProblem(result.message);
      }
    });
  }

  function runConfirmed() {
    const action = confirm;
    if (!action || inFlight.current) return;
    inFlight.current = true;
    setProblem(null);
    startTransition(async () => {
      let result;
      try {
        result = action === "publish"
          ? await publishWebsiteAction(version.current)
          : await discardWebsiteDraftAction(version.current);
      } catch {
        setProblem("That did not go through. Check your connection and try again.");
        return;
      } finally { inFlight.current = false; }
      setConfirm(null);
      if (!result.ok) { setProblem(result.message); return; }
      version.current = null;
      setHasDraft(false);
      setEditedBy(null);
      if (action === "publish") { setLive(edit); setSaved(edit); } else { setEdit(live); setSaved(live); }
      setSuccess(result.message);
      router.refresh();
    });
  }

  const previewBlocked = pending || unsaved;
  const previewLink = (lang: "en" | "sw", label: string) => (
    <a
      href={`/api/website-preview?mode=on&lang=${lang}`}
      target="_blank"
      rel="noreferrer"
      aria-disabled={previewBlocked || undefined}
      onClick={(event) => { if (previewBlocked) event.preventDefault(); }}
      className="admin-link-button"
      style={previewBlocked ? { opacity: 0.4, pointerEvents: "none" } : undefined}
    >
      <Icon name="arrowUpRight" />{label}
    </a>
  );

  return (
    <>
      {problem && (
        <div className="mb-4"><AdminNotice>{problem}</AdminNotice></div>
      )}
      {success && (
        <p role="status" className="mb-4 rounded-xl bg-lime-50 p-3 text-sm font-semibold text-lime-800">{success}</p>
      )}

      <SectionTitle>Publishing</SectionTitle>
      <Card className="mb-5 space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {unpublished ? <Badge tone="warn">Unpublished changes</Badge> : <Badge tone="good">Live — no unpublished changes</Badge>}
          {unpublished && editedBy && <span className="text-xs font-medium text-slate-500">Last edited by {editedBy}</span>}
        </div>
        <p className="text-sm font-medium text-slate-600">
          {unpublished
            ? `Customers still see the live website. Waiting to go live: ${changes.join(", ")}.`
            : "What you see below is what customers see. Edits are saved as a draft first."}
        </p>
        {mayEdit && (
          <div className="flex flex-wrap gap-2">
            {previewLink("en", "Preview in English")}
            {previewLink("sw", "Preview in Kiswahili")}
            <Button variant="accent" icon="check" disabled={!hasDraft || unsaved || pending} onClick={() => setConfirm("publish")}>Publish…</Button>
            <Button variant="secondary" disabled={!hasDraft || pending} onClick={() => setConfirm("discard")}>Discard draft…</Button>
          </div>
        )}
        {mayEdit && previewBlocked && (
          <p className="text-xs font-medium text-slate-500">Saving your last change — Preview works as soon as it is saved.</p>
        )}
      </Card>

      <SectionTitle action={<SaveState state={save} />}>The strip above the header</SectionTitle>
      <Card className="mb-5 space-y-4 p-4">
        <Toggle busy={pending}
          label="Show the strip"
          hint={edit.showAnnouncement ? "Customers see it above the header once published." : "Hidden."}
          checked={edit.showAnnouncement}
          disabled={!mayEdit || pending}
          onChange={(value) => {
            set("showAnnouncement", value);
            submit({ ...edit, showAnnouncement: value });
          }}
        />
        <Pair
          disabled={!mayEdit || pending}
          onSave={() => submit()}
          label="Announcement"
          hint="One short line. Leave it empty to use the website's own wording."
          en={edit.announcementEn}
          sw={edit.announcementSw}
          onEn={(value) => set("announcementEn", value)}
          onSw={(value) => set("announcementSw", value)}
        />
      </Card>

      <SectionTitle>The top of the homepage</SectionTitle>
      <Card className="mb-5 space-y-4 p-4">
        <Pair
          disabled={!mayEdit || pending}
          onSave={() => submit()}
          label="Headline"
          en={edit.heroHeadingEn}
          sw={edit.heroHeadingSw}
          onEn={(value) => set("heroHeadingEn", value)}
          onSw={(value) => set("heroHeadingSw", value)}
        />
        <Pair
          disabled={!mayEdit || pending}
          onSave={() => submit()}
          label="Supporting line"
          long
          en={edit.heroSubEn}
          sw={edit.heroSubSw}
          onEn={(value) => set("heroSubEn", value)}
          onSw={(value) => set("heroSubSw", value)}
        />
        <Pair
          disabled={!mayEdit || pending}
          onSave={() => submit()}
          label="Button words"
          en={edit.heroCtaLabelEn}
          sw={edit.heroCtaLabelSw}
          onEn={(value) => set("heroCtaLabelEn", value)}
          onSw={(value) => set("heroCtaLabelSw", value)}
        />
        <Field label="Where the button goes" hint="A page on this website, like /shop.">
          <input
            value={edit.heroCtaHref ?? ""}
            onChange={(event) => set("heroCtaHref", event.target.value)}
            onBlur={() => submit()}
            disabled={!mayEdit || pending}
            className={inputClass}
            placeholder="/shop"
          />
        </Field>
      </Card>

      <SectionTitle>Promotion band</SectionTitle>
      <Card className="mb-5 space-y-4 p-4">
        <Toggle busy={pending}
          label="Show the promotion band"
          hint={
            !edit.promoBannerVisible
              ? "Hidden."
              : (edit.promoBannerEn ?? "").trim() || (edit.promoBannerSw ?? "").trim()
                ? "Customers see it just below the top of the homepage."
                : "Switched on, but nothing appears until a promotion is written below."
          }
          checked={edit.promoBannerVisible}
          disabled={!mayEdit || pending}
          onChange={(value) => {
            set("promoBannerVisible", value);
            submit({ ...edit, promoBannerVisible: value });
          }}
        />
        <Pair
          disabled={!mayEdit || pending}
          onSave={() => submit()}
          label="Promotion"
          hint="e.g. Free delivery in Mikocheni this week."
          en={edit.promoBannerEn}
          sw={edit.promoBannerSw}
          onEn={(value) => set("promoBannerEn", value)}
          onSw={(value) => set("promoBannerSw", value)}
        />
      </Card>

      <SectionTitle>What appears on the homepage</SectionTitle>
      <Card className="mb-5 grid gap-2 p-4">
        {/*
          One switch per section the homepage actually draws, in page order.
          "Best sellers" and "Category product rows" are not here: no such sections
          exist, and a switch that changes nothing is worse than a missing one.
          Their columns stay unchanged in the full draft for any future sections.
        */}
        {(
          [
            ["showBrands","Brand logos","The moving strip of brand logos under the top of the page."],
            ["showCategories","Shop by need","The “Shop by need” tiles: Laundry, Kitchen, Washroom, Housekeeping and Personal care. When off, the “Browse categories” link at the top opens the shop instead."],
            ["showFeatured","Featured products and Surfex video","The shelf of six hand-picked products and the Surfex video below it. These products are chosen in the website design, not by the Featured or Best seller switches on a product."],
            ["showTrust","Why Jojo","The “Why Jojo” promises and the dark “How it looks” band below them."],
            ["showHowItWorks","How ordering works","The five steps from cart to doorstep."],
            ["showDeliveryBanner","Closing band","The dark-blue “One order. Whole house sorted.” band at the bottom, with Shop all and Track an order."],
          ] as const
        ).map(([key, label, hint]) => (
          <Toggle busy={pending}
            key={key}
            label={label}
            hint={hint}
            checked={edit[key]}
            disabled={!mayEdit || pending}
            onChange={(value) => {
              set(key, value);
              submit({ ...edit, [key]: value });
            }}
          />
        ))}
      </Card>

      {!mayEdit && (
        <Card className="mb-5 p-4">
          <p className="text-sm font-medium text-slate-500">
            The website&rsquo;s words are the Owner&rsquo;s to change.
          </p>
        </Card>
      )}

      <p className="flex items-start gap-2 rounded-xl bg-slate-100 p-3 text-xs font-medium text-slate-600">
        <Icon name="sparkle" className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
        Changes here are saved as a draft and do not appear on the website until you press Publish.
        Use Preview to see the homepage with your changes first. A Kiswahili box left empty shows the
        English, and a box left empty in both languages uses the website&rsquo;s own wording — nothing
        is ever machine-translated, and nothing here can leave the homepage blank.
      </p>

      <Sheet
        open={confirm === "publish"}
        onClose={() => setConfirm(null)}
        title="Publish these changes?"
        busy={pending}
        error={confirm === "publish" ? problem : null}
      >
        <p className="text-sm font-medium text-slate-600">
          Customers will see this straight away. It will be recorded in the Activity Log with your name.
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm font-semibold text-slate-800">
          {changes.length === 0 ? <li>No visible changes — the draft matches what is live.</li> : changes.map((label) => <li key={label}>{label}</li>)}
        </ul>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirm(null)} disabled={pending}>Not yet</Button>
          <Button variant="accent" onClick={runConfirmed} busy={pending}>Publish now</Button>
        </div>
      </Sheet>

      <Sheet
        open={confirm === "discard"}
        onClose={() => setConfirm(null)}
        title="Discard the draft?"
        busy={pending}
        error={confirm === "discard" ? problem : null}
      >
        <p className="text-sm font-medium text-slate-600">
          Your unpublished changes will be thrown away and the page will show what is live. The website itself does not change.
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirm(null)} disabled={pending}>Keep editing</Button>
          <Button variant="danger" onClick={runConfirmed} busy={pending}>Discard draft</Button>
        </div>
      </Sheet>
    </>
  );
}
