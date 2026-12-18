"use client";

import { AdminNotice } from "../AdminState";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card, Field, SaveState, SectionTitle, Toggle, inputClass } from "@/components/admin/ui";
import { Icon } from "@/components/ui/Icon";
import { can, type Role } from "@/lib/admin/permissions";
import { saveWebsiteAction } from "@/lib/admin/owner-actions";
import type { WebsiteContent } from "@/lib/admin/settings";

/**
 * The words on the homepage, and which parts of it appear.
 *
 * Named slots, not a page builder — the same decision Build 04 made and the
 * reason this screen is still four cards rather than a canvas. What changed is
 * that it saves.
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
 * the input, and took the cursor with it: an Owner could type one character at a
 * time, and the blur that saves never fired on the element they were typing in.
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

export function WebsiteSettings({ content, role, updatedAt }: { content: WebsiteContent; role: Role; updatedAt?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const inFlight = useRef(false);
  const version = useRef(updatedAt);
  const [draft, setDraft] = useState<WebsiteContent>(content);
  const [save, setSave] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const [problem, setProblem] = useState<string | null>(null);

  const mayEdit = can(role, "website.manage");

  const set = <K extends keyof WebsiteContent>(key: K, value: WebsiteContent[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  function submit(next: WebsiteContent = draft) {
    if (inFlight.current) return;
    inFlight.current = true;
    setSave("saving");
    setProblem(null);
    startTransition(async () => {
      let result;
      try { result = await saveWebsiteAction(next, version.current); } catch {
        setSave("failed");
        setProblem("Could not save the change. Check your connection and try again.");
        return;
      } finally { inFlight.current = false; }
      if (result.ok) {
        version.current = result.updatedAt;
        setSave("saved");
        router.refresh();
        window.setTimeout(() => setSave("idle"), 3000);
      } else {
        setSave("failed");
        setProblem(result.message);
      }
    });
  }

  return (
    <>
      {problem && (
        <div className="mb-4"><AdminNotice>{problem}</AdminNotice></div>
      )}

      <SectionTitle action={<SaveState state={save} />}>The strip above the header</SectionTitle>
      <Card className="mb-5 space-y-4 p-4">
        <Toggle busy={pending}
          label="Show the strip"
          hint={draft.showAnnouncement ? "Customers see it above the header." : "Hidden."}
          checked={draft.showAnnouncement}
          disabled={!mayEdit || pending}
          onChange={(value) => {
            set("showAnnouncement", value);
            submit({ ...draft, showAnnouncement: value });
          }}
        />
        <Pair
          disabled={!mayEdit || pending}
          onSave={() => submit()}
          label="Announcement"
          hint="One short line. Leave it empty to use the website's own wording."
          en={draft.announcementEn}
          sw={draft.announcementSw}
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
          en={draft.heroHeadingEn}
          sw={draft.heroHeadingSw}
          onEn={(value) => set("heroHeadingEn", value)}
          onSw={(value) => set("heroHeadingSw", value)}
        />
        <Pair
          disabled={!mayEdit || pending}
          onSave={() => submit()}
          label="Supporting line"
          long
          en={draft.heroSubEn}
          sw={draft.heroSubSw}
          onEn={(value) => set("heroSubEn", value)}
          onSw={(value) => set("heroSubSw", value)}
        />
        <Pair
          disabled={!mayEdit || pending}
          onSave={() => submit()}
          label="Button words"
          en={draft.heroCtaLabelEn}
          sw={draft.heroCtaLabelSw}
          onEn={(value) => set("heroCtaLabelEn", value)}
          onSw={(value) => set("heroCtaLabelSw", value)}
        />
        <Field label="Where the button goes" hint="A page on this website, like /shop.">
          <input
            value={draft.heroCtaHref ?? ""}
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
            !draft.promoBannerVisible
              ? "Hidden."
              : (draft.promoBannerEn ?? "").trim() || (draft.promoBannerSw ?? "").trim()
                ? "Customers see it just below the top of the homepage."
                : "Switched on, but nothing appears until a promotion is written below."
          }
          checked={draft.promoBannerVisible}
          disabled={!mayEdit || pending}
          onChange={(value) => {
            set("promoBannerVisible", value);
            submit({ ...draft, promoBannerVisible: value });
          }}
        />
        <Pair
          disabled={!mayEdit || pending}
          onSave={() => submit()}
          label="Promotion"
          hint="e.g. Free delivery in Mikocheni this week."
          en={draft.promoBannerEn}
          sw={draft.promoBannerSw}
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
            checked={draft[key]}
            disabled={!mayEdit || pending}
            onChange={(value) => {
              set(key, value);
              submit({ ...draft, [key]: value });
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
        Changes appear on the website straight away. A Kiswahili box left empty shows the English,
        and a box left empty in both languages uses the website&rsquo;s own wording — nothing is ever
        machine-translated, and nothing here can leave the homepage blank.
      </p>
    </>
  );
}
