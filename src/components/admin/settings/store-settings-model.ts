/**
 * Store Settings (ADMIN-UI W3): the plain logic behind the one Save bar.
 *
 * Every field is held as the text the person typed. A field counts as changed
 * only when what would be saved differs from what is saved (surrounding spaces
 * never count, and "030" minutes equal "30"). The checks mirror the two server
 * actions, so a save that reaches the server can only fail for server reasons
 * (connection, someone else saved, permission).
 */
import { parseReservationMinutes } from "@/lib/admin/reservation-input";
import { platforms, validSocial, type Platform, type SocialLinks } from "@/lib/socials";
import type { BusinessSettings, ReservationSettings } from "@/lib/admin/settings";

export const CONTACT_FIELDS = ["whatsapp", "phone", "email", "address"] as const;
export const HOLD_FIELDS = ["warning", "expiry"] as const;
export type ContactField = typeof CONTACT_FIELDS[number];
export type HoldField = typeof HOLD_FIELDS[number];
export type FieldKey = ContactField | HoldField | Platform;
/** Display order, which is also the order "what changed" is listed in. */
export const FIELD_ORDER: readonly FieldKey[] = [...CONTACT_FIELDS, ...HOLD_FIELDS, ...platforms];
export type Values = Record<FieldKey, string>;

const PHONE_SHAPE = /^\+[1-9][0-9]{7,14}$/;
const minutesText = (value: number | null) => value === null ? "" : String(value);

export function valuesFrom(business: BusinessSettings, reservation: ReservationSettings): Values {
  return {
    whatsapp: business.whatsappE164 ?? "",
    phone: business.phoneE164 ?? "",
    email: business.contactEmail ?? "",
    address: business.addressLine ?? "",
    warning: minutesText(reservation.warningMinutes),
    expiry: minutesText(reservation.expiryMinutes),
    Instagram: business.socials?.Instagram ?? "",
    Facebook: business.socials?.Facebook ?? "",
    TikTok: business.socials?.TikTok ?? "",
  };
}

const isHold = (key: FieldKey): key is HoldField => key === "warning" || key === "expiry";
const isSocial = (key: FieldKey): key is Platform => (platforms as readonly string[]).includes(key);

/** True when saving `b` would store the same thing as `a`. */
export function sameValue(key: FieldKey, a: string, b: string): boolean {
  if (isHold(key)) {
    const left = parseReservationMinutes(a);
    const right = parseReservationMinutes(b);
    if (left.ok && right.ok) return left.value === right.value;
  }
  return a.trim() === b.trim();
}

export function changedFields(base: Values, draft: Values): FieldKey[] {
  return FIELD_ORDER.filter(key => !sameValue(key, base[key], draft[key]));
}

export type ProblemCode = "phoneCode" | "whatsappCode" | "timesInvalid" | "expiryOrder" | "socialHttps";
export interface Problem { field: FieldKey; code: ProblemCode }

/** The server actions' own rules, checked before anything is sent. Only `editable` fields are checked. */
export function findProblems(draft: Values, editable: { business: boolean; socials: boolean }): Problem[] {
  const problems: Problem[] = [];
  if (editable.business) {
    const whatsapp = draft.whatsapp.trim();
    const phone = draft.phone.trim();
    if (whatsapp && !PHONE_SHAPE.test(whatsapp)) problems.push({ field: "whatsapp", code: "whatsappCode" });
    if (phone && !PHONE_SHAPE.test(phone)) problems.push({ field: "phone", code: "phoneCode" });
    const warning = parseReservationMinutes(draft.warning);
    const expiry = parseReservationMinutes(draft.expiry);
    if (!warning.ok) problems.push({ field: "warning", code: "timesInvalid" });
    if (!expiry.ok) problems.push({ field: "expiry", code: "timesInvalid" });
    if (warning.ok && expiry.ok && warning.value !== null && expiry.value !== null && expiry.value < warning.value) {
      problems.push({ field: "expiry", code: "expiryOrder" });
    }
  }
  if (editable.socials) {
    for (const platform of platforms) {
      const value = draft[platform].trim();
      if (value && !validSocial(platform, value)) problems.push({ field: platform, code: "socialHttps" });
    }
  }
  return problems.sort((a, b) => FIELD_ORDER.indexOf(a.field) - FIELD_ORDER.indexOf(b.field));
}

/** Which of the two existing server actions a save needs. */
export function savePlan(changed: readonly FieldKey[], editable: { business: boolean; socials: boolean }) {
  return {
    business: editable.business && changed.some(key => !isSocial(key)),
    socials: editable.socials && changed.some(isSocial),
  };
}

/** The arguments `saveBusinessAction` takes, built from the draft. */
export function businessArguments(draft: Values, saved: BusinessSettings): [BusinessSettings, ReservationSettings] {
  const minutes = (text: string) => { const parsed = parseReservationMinutes(text); return parsed.ok ? parsed.value : null; };
  return [
    { ...saved, whatsappE164: draft.whatsapp, phoneE164: draft.phone, contactEmail: draft.email, addressLine: draft.address },
    { warningMinutes: minutes(draft.warning), expiryMinutes: minutes(draft.expiry) },
  ];
}

export function socialArguments(draft: Values): SocialLinks {
  return Object.fromEntries(platforms.map(platform => [platform, draft[platform]])) as SocialLinks;
}

/** After a part saves, its fields' saved values become what was just sent. */
export function rebase(base: Values, draft: Values, part: "business" | "socials"): Values {
  const next = { ...base };
  for (const key of FIELD_ORDER) if ((part === "socials") === isSocial(key)) next[key] = draft[key].trim();
  return next;
}

/**
 * Which field a server refusal is about, matched against the admin's own
 * dictionary (the server answers in the same language). Null when the refusal
 * is about the whole save (stale version, permission, connection).
 */
export function fieldForMessage(message: string, t: {
  phoneCode: string; whatsappCode: string; wholeMinutes: string; warningZero: string;
  expiryZero: string; expiryOrder: string; socialHttps: string;
}): FieldKey | null {
  if (message === t.whatsappCode) return "whatsapp";
  if (message === t.phoneCode) return "phone";
  if (message === t.wholeMinutes || message === t.warningZero) return "warning";
  if (message === t.expiryZero || message === t.expiryOrder) return "expiry";
  for (const platform of platforms) if (message === t.socialHttps.replace("{platform}", platform)) return platform;
  return null;
}

/* ------------------------------------------------------------ leave warning */

export interface LeaveClick {
  button: number;
  metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean;
  defaultPrevented: boolean;
}
export interface LeaveAnchor { href: string; target: string; download: boolean }

/**
 * Where a click on a link takes this tab away to, or null when it does not
 * leave the page: new tabs and windows (modifier keys, middle button, a
 * target), downloads, mail and phone links, and jumps within this page.
 */
export function leaveDestination(click: LeaveClick, anchor: LeaveAnchor | null, here: string): string | null {
  if (!anchor || click.defaultPrevented || click.button !== 0) return null;
  if (click.metaKey || click.ctrlKey || click.shiftKey || click.altKey) return null;
  if (anchor.download || (anchor.target && anchor.target.toLowerCase() !== "_self")) return null;
  let from: URL; let to: URL;
  try { from = new URL(here); to = new URL(anchor.href, here); } catch { return null; }
  if (to.protocol !== "http:" && to.protocol !== "https:") return null;
  if (to.origin === from.origin && to.pathname === from.pathname && to.search === from.search) return null;
  return to.href;
}

/** Warn only while something is unsaved. */
export function shouldWarn(changedCount: number): boolean {
  return changedCount > 0;
}
