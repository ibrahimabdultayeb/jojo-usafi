"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { authorize } from "./authorize";
import { getServiceRoleSupabase } from "@/lib/supabase/admin";
import { getServerSupabase } from "@/lib/supabase/server";
import { platforms, validSocial, type SocialLinks } from "@/lib/socials";
import { site } from "@/lib/site";
import type { Role } from "./permissions";
import type { BusinessSettings, ReservationSettings } from "./settings";
import { adminCopy } from "./locale";
import { fill } from "@/lib/i18n";

/**
 * The things only an Owner does: staff, the shop's own details, and the words
 * on the homepage.
 *
 * Every one goes through `authorize()` first and is refused a second time by
 * Row Level Security, which admits only an Owner to `admin_profiles` and
 * `shop_settings`. The two checks are deliberate: this one produces a sentence,
 * and the database one produces the guarantee.
 */

export interface ActionResult {
  readonly ok: boolean;
  readonly message: string;
  readonly updatedAt?: string;
}

const failed = (message: string): ActionResult => ({ ok: false, message });
const done = (message: string): ActionResult => ({ ok: true, message });

/* ------------------------------------------------------------------ staff */

/** The staff messages and role names, in the admin's language (ADMIN-I18N). */
async function teamCopy() {
  const dict = await adminCopy();
  return { t: dict.admin.team, role: (value: Role) => dict.adminToolbar[value] };
}

/**
 * Invite somebody.
 *
 * Supabase sends the email and owns the credential; nothing here ever sees or
 * sets a password, and none is displayed. The link comes back to
 * `/admin/set-password`, which is the screen that finishes the job.
 *
 * If email is not configured on the project the invitation still creates the
 * staff record, and the report says so — the person can then ask for their own
 * link from the sign-in screen, which reaches exactly the same place. A
 * half-done job described accurately beats a whole one claimed falsely.
 */
export async function inviteStaffAction(
  name: string,
  email: string,
  role: Role,
): Promise<ActionResult> {
  const auth = await authorize("staff.manage");
  if (!auth.ok) return failed(auth.message);
  const { t, role: roleLabel } = await teamCopy();

  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (cleanName.length < 2) return failed(t.nameNeeded);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail)) return failed(t.notEmail);

  // An Owner is never created by invitation. The first one is claimed through
  // the bootstrap, and any further one is a deliberate promotion of somebody
  // who already works here.
  if (role === "owner") {
    return failed(t.noOwnerInvite);
  }

  if (role !== "manager" && role !== "order_staff") return failed(t.chooseRole);

  const db = getServiceRoleSupabase();

  const { data: existing, error: lookupError } = await db
    .from("admin_profiles")
    .select("id, active")
    .eq("email", cleanEmail)
    .maybeSingle();

  if (lookupError) return failed(t.checkFailed);

  if (existing) {
    return failed(existing.active ? t.exists : t.existsOff);
  }

  let authUserId: string | null = null;
  let emailed = false;

  const invited = await db.auth.admin.inviteUserByEmail(cleanEmail, {
    data: { invited_as: role, invited_by: auth.staff.name },
    // Where the link in the email comes back to. Without it Supabase uses the
    // project's Site URL, which is whatever was configured last — and on a
    // deployment that is usually still somebody's laptop.
    redirectTo: `${site.url}/admin/set-password`,
  });

  if (invited.data?.user) {
    authUserId = invited.data.user.id;
    emailed = true;
  } else {
    // Most often: this project has no email sender configured. The staff record
    // is still worth creating — the Owner can share the sign-in link and the
    // person can set a password through the ordinary reset flow.
    const created = await db.auth.admin.createUser({
      email: cleanEmail,
      email_confirm: false,
      user_metadata: { invited_as: role, invited_by: auth.staff.name },
    });
    if (created.data?.user) authUserId = created.data.user.id;
  }

  if (!authUserId) return failed(t.noAccount);

  const { error } = await db.from("admin_profiles").insert({
    auth_user_id: authUserId,
    full_name: cleanName,
    email: cleanEmail,
    role,
    active: true,
    invited_at: new Date().toISOString(),
  });

  if (error) return failed(t.partial);

  revalidatePath("/admin/more/staff");

  // Both halves of this are true, and they are different situations.
  //
  // The email went: the person follows the link and chooses a password. The
  // email did not go — most often because this Supabase project has no email
  // sender configured — and the account still exists, so they can ask for a
  // link themselves from the sign-in screen. Saying which happened is the
  // difference between the Owner waiting and the Owner making a phone call.
  return done(fill(emailed ? t.invited : t.addedNoEmail, { name: cleanName, role: roleLabel(role) }));
}

export async function changeStaffRoleAction(staffId: string, role: Role): Promise<ActionResult> {
  const auth = await authorize("staff.manage");
  if (!auth.ok) return failed(auth.message);
  const { t, role: roleLabel } = await teamCopy();
  if (staffId === auth.staff.adminId) return failed(t.ownRole);
  if (!["owner", "manager", "order_staff"].includes(role)) return failed(t.validRole);

  // Written through the CALLER'S session so the Owner-only policy is the thing
  // that decides, not this function. A Manager who reached here is refused by
  // PostgreSQL, and the row count says so.
  const supabase = await getServerSupabase();
  const { data, error } = await supabase
    .from("admin_profiles")
    .update({ role })
    .eq("id", staffId)
    .select("id, full_name");

  if (error) {
    // The last-Owner trigger speaks plainly enough to pass straight through.
    return failed(error.message);
  }
  if (!data || data.length === 0) {
    return failed(t.notAllowed);
  }

  revalidatePath("/admin/more/staff");
  return done(fill(t.roleChanged, { name: data[0].full_name, role: roleLabel(role) }));
}

export async function setStaffActiveAction(staffId: string, active: boolean): Promise<ActionResult> {
  const auth = await authorize("staff.manage");
  if (!auth.ok) return failed(auth.message);
  const { t } = await teamCopy();

  if (staffId === auth.staff.adminId && !active) {
    return failed(t.selfOff);
  }

  const supabase = await getServerSupabase();
  const { data, error } = await supabase
    .from("admin_profiles")
    .update({ active })
    .eq("id", staffId)
    .select("id, full_name");

  if (error) return failed(error.message);
  if (!data || data.length === 0) return failed(t.notAllowed);

  revalidatePath("/admin/more/staff");
  return done(fill(active ? t.backOn : t.off, { name: data[0].full_name }));
}

/* --------------------------------------------------------------- settings */

// The Website page's words and switches are no longer saved here: they go
// through a draft and an explicit publish in ./website-actions.ts.

export async function saveBusinessAction(
  business: BusinessSettings,
  reservation: ReservationSettings,
  expectedUpdatedAt?: string,
): Promise<ActionResult> {
  const auth = await authorize("settings.manage");
  if (!auth.ok) return failed(auth.message);
  const dict = await adminCopy();
  const t = dict.admin.settings;
  if (!expectedUpdatedAt) return failed(t.reload);

  const clean = (value: string | null) => {
    const trimmed = (value ?? "").trim();
    return trimmed === "" ? null : trimmed;
  };

  const phone = clean(business.phoneE164);
  const whatsapp = clean(business.whatsappE164);
  const shape = /^\+[1-9][0-9]{7,14}$/;

  if (phone && !shape.test(phone)) {
    return failed(t.phoneCode);
  }
  if (whatsapp && !shape.test(whatsapp)) {
    return failed(t.whatsappCode);
  }

  const { warningMinutes, expiryMinutes } = reservation;
  if ([warningMinutes, expiryMinutes].some(value => value !== null && (!Number.isInteger(value) || value <= 0 || value > 2_147_483_647))) {
    return failed(t.wholeMinutes);
  }
  if (warningMinutes !== null && warningMinutes <= 0) return failed(t.warningZero);
  if (expiryMinutes !== null && expiryMinutes <= 0) return failed(t.expiryZero);
  if (warningMinutes !== null && expiryMinutes !== null && expiryMinutes < warningMinutes) {
    return failed(t.expiryOrder);
  }

  const supabase = await getServerSupabase();
  const { data: rows, error } = await supabase
    .from("shop_settings")
    .update({
      whatsapp_e164: whatsapp,
      phone_e164: phone,
      contact_email: clean(business.contactEmail),
      address_line: clean(business.addressLine),
      reservation_warning_minutes: warningMinutes,
      reservation_expiry_minutes: expiryMinutes,
    })
    .eq("id", true)
    .eq("updated_at", expectedUpdatedAt)
    .select("id, updated_at");

  if (error) return failed(fill(t.notSaved, { error: error.message }));

  // The same trap as above: only an Owner may write this row, and a refusal
  // arrives as zero rows rather than as an error.
  if (!rows || rows.length === 0) {
    return failed(dict.admin.messages.conflict);
  }

  revalidateTag("catalogue");
  revalidatePath("/", "layout");
  revalidatePath("/admin/more/settings");

  return { ok: true, message: dict.admin.messages.saved, updatedAt: rows[0].updated_at };
}

/** Only this narrow settings action also accepts managers. */
export async function saveSocialLinks(links: SocialLinks, version?: string): Promise<ActionResult> {
  const auth = await authorize("settings.socials");
  if (!auth.ok) return failed(auth.message);
  const dict = await adminCopy();
  const t = dict.admin.settings;
  if (!version) return failed(t.reloadShort);
  const clean: SocialLinks = {};
  for (const platform of platforms) {
    const raw = links?.[platform];
    if (typeof raw !== "string" && raw !== null) return failed(t.reloadShort);
    const value = raw?.trim() || null;
    if (value && !validSocial(platform, value)) return failed(fill(t.socialHttps, { platform }));
    clean[platform] = value;
  }
  const db = await getServerSupabase();
  const { data, error } = await db.rpc("jojo_save_social_links", {
    p_version: version, p_instagram: clean.Instagram ?? null, p_facebook: clean.Facebook ?? null, p_tiktok: clean.TikTok ?? null,
  });
  if (error) return failed(t.socialFailed);
  if (!data) return failed(t.socialStale);
  revalidateTag("catalogue");
  revalidatePath("/", "layout");
  return { ok: true, updatedAt: data, message: dict.admin.messages.saved };
}
