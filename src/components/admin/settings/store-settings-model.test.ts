import { describe, expect, it } from "vitest";
import { en } from "@/lib/i18n/dictionaries/en";
import { sw } from "@/lib/i18n/dictionaries/sw";
import { fill } from "@/lib/i18n";
import {
  businessArguments, changedFields, fieldForMessage, findProblems, leaveDestination, rebase,
  sameValue, savePlan, shouldWarn, socialArguments, valuesFrom, type LeaveClick, type Values,
} from "./store-settings-model";

const saved = valuesFrom(
  { whatsappE164: "+255712345678", phoneE164: null, contactEmail: "hello@example.com", addressLine: null,
    logoMediaId: null, socials: { Instagram: "https://www.instagram.com/jojo", Facebook: null } },
  { warningMinutes: 30, expiryMinutes: null },
);
const edit = (patch: Partial<Values>): Values => ({ ...saved, ...patch });
const all = { business: true, socials: true };

describe("Store Settings change tracking", () => {
  it("reads saved settings as text, with empty for anything not set", () => {
    expect(saved).toEqual({
      whatsapp: "+255712345678", phone: "", email: "hello@example.com", address: "",
      warning: "30", expiry: "", Instagram: "https://www.instagram.com/jojo", Facebook: "", TikTok: "",
    });
  });

  it("counts nothing when the draft matches what is saved", () => {
    expect(changedFields(saved, saved)).toEqual([]);
    expect(shouldWarn(changedFields(saved, saved).length)).toBe(false);
  });

  it("lists each changed field once, in page order", () => {
    const draft = edit({ TikTok: "https://www.tiktok.com/@jojo", phone: "+255222110456", expiry: "120" });
    expect(changedFields(saved, draft)).toEqual(["phone", "expiry", "TikTok"]);
    expect(shouldWarn(3)).toBe(true);
  });

  it("ignores surrounding spaces and leading zeros in minutes, as the server stores them", () => {
    expect(changedFields(saved, edit({ email: "  hello@example.com ", warning: "030" }))).toEqual([]);
    expect(sameValue("warning", "30", " 30")).toBe(true);
    expect(sameValue("warning", "30", "31")).toBe(false);
  });

  it("counts a typing mistake in minutes as a change, so it is never silently dropped", () => {
    expect(changedFields(saved, edit({ warning: "3o" }))).toEqual(["warning"]);
  });

  it("clearing a field is a change back to not set", () => {
    expect(changedFields(saved, edit({ whatsapp: "" }))).toEqual(["whatsapp"]);
  });

  it("after a part saves, only that part stops counting as changed", () => {
    const draft = edit({ phone: " +255222110456 ", Facebook: "https://facebook.com/jojo" });
    const afterBusiness = rebase(saved, draft, "business");
    expect(changedFields(afterBusiness, draft)).toEqual(["Facebook"]);
    expect(afterBusiness.phone).toBe("+255222110456");
    expect(changedFields(rebase(afterBusiness, draft, "socials"), draft)).toEqual([]);
  });
});

describe("Store Settings checks before saving", () => {
  it("accepts today's saved values", () => {
    expect(findProblems(saved, all)).toEqual([]);
  });

  it("asks for the country code on both numbers", () => {
    expect(findProblems(edit({ whatsapp: "0712345678", phone: "0222110456" }), all)).toEqual([
      { field: "whatsapp", code: "whatsappCode" }, { field: "phone", code: "phoneCode" },
    ]);
  });

  it("keeps the minutes rules: whole minutes above zero, and release not before the warning", () => {
    expect(findProblems(edit({ warning: "0" }), all)).toEqual([{ field: "warning", code: "timesInvalid" }]);
    expect(findProblems(edit({ expiry: "1.5" }), all)).toEqual([{ field: "expiry", code: "timesInvalid" }]);
    expect(findProblems(edit({ warning: "60", expiry: "30" }), all)).toEqual([{ field: "expiry", code: "expiryOrder" }]);
    expect(findProblems(edit({ warning: "30", expiry: "30" }), all)).toEqual([]);
    expect(findProblems(edit({ warning: "", expiry: "" }), all)).toEqual([]);
  });

  it("checks social links against their own site", () => {
    expect(findProblems(edit({ Facebook: "http://facebook.com/jojo", TikTok: "https://example.com" }), all)).toEqual([
      { field: "Facebook", code: "socialHttps" }, { field: "TikTok", code: "socialHttps" },
    ]);
  });

  it("does not check fields this person cannot save", () => {
    const draft = edit({ phone: "nope", Facebook: "nope" });
    expect(findProblems(draft, { business: false, socials: true })).toEqual([{ field: "Facebook", code: "socialHttps" }]);
    expect(findProblems(draft, { business: true, socials: false })).toEqual([{ field: "phone", code: "phoneCode" }]);
  });
});

describe("Store Settings save plan", () => {
  it("uses only the server actions the changes need", () => {
    expect(savePlan(["phone"], all)).toEqual({ business: true, socials: false });
    expect(savePlan(["Instagram"], all)).toEqual({ business: false, socials: true });
    expect(savePlan(["expiry", "TikTok"], all)).toEqual({ business: true, socials: true });
    expect(savePlan(["phone", "TikTok"], { business: false, socials: true })).toEqual({ business: false, socials: true });
  });

  it("sends the draft in the shapes the existing actions take", () => {
    const draft = edit({ phone: "+255222110456", warning: "45", expiry: "", Facebook: "https://facebook.com/jojo" });
    const [business, reservation] = businessArguments(draft, { whatsappE164: null, phoneE164: null, contactEmail: null, addressLine: null, logoMediaId: "logo-1" });
    expect(business).toMatchObject({ phoneE164: "+255222110456", whatsappE164: "+255712345678", logoMediaId: "logo-1" });
    expect(reservation).toEqual({ warningMinutes: 45, expiryMinutes: null });
    expect(socialArguments(draft)).toEqual({ Instagram: "https://www.instagram.com/jojo", Facebook: "https://facebook.com/jojo", TikTok: "" });
  });

  it("points a server refusal at its field, in either language", () => {
    for (const dict of [en, sw]) {
      const t = dict.admin.settings;
      expect(fieldForMessage(t.phoneCode, t)).toBe("phone");
      expect(fieldForMessage(t.whatsappCode, t)).toBe("whatsapp");
      expect(fieldForMessage(t.expiryOrder, t)).toBe("expiry");
      expect(fieldForMessage(t.wholeMinutes, t)).toBe("warning");
      expect(fieldForMessage(fill(t.socialHttps, { platform: "TikTok" }), t)).toBe("TikTok");
      expect(fieldForMessage(t.socialStale, t)).toBeNull();
      expect(fieldForMessage(dict.admin.messages.conflict, t)).toBeNull();
    }
  });
});

describe("Store Settings leave warning", () => {
  const here = "http://127.0.0.1:3015/admin/more/settings";
  const click: LeaveClick = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, defaultPrevented: false };
  const link = (href: string, extra: Partial<{ target: string; download: boolean }> = {}) => ({ href, target: "", download: false, ...extra });

  it("catches a plain click on another admin page", () => {
    expect(leaveDestination(click, link("/admin/orders"), here)).toBe("http://127.0.0.1:3015/admin/orders");
    expect(leaveDestination(click, link("/admin/more"), here)).toBe("http://127.0.0.1:3015/admin/more");
  });

  it("catches the same page with a different language, and links off the site", () => {
    expect(leaveDestination(click, link("/admin/more/settings?lang=sw"), here)).toBe("http://127.0.0.1:3015/admin/more/settings?lang=sw");
    expect(leaveDestination(click, link("https://www.instagram.com/jojo"), here)).toBe("https://www.instagram.com/jojo");
  });

  it("lets jumps within this page through (the section list)", () => {
    expect(leaveDestination(click, link("#settings-holding"), here)).toBeNull();
    expect(leaveDestination(click, link("/admin/more/settings#settings-social"), here)).toBeNull();
  });

  it("lets new tabs, downloads, mail and phone links through", () => {
    expect(leaveDestination({ ...click, ctrlKey: true }, link("/admin/orders"), here)).toBeNull();
    expect(leaveDestination({ ...click, metaKey: true }, link("/admin/orders"), here)).toBeNull();
    expect(leaveDestination({ ...click, button: 1 }, link("/admin/orders"), here)).toBeNull();
    expect(leaveDestination(click, link("/admin/orders", { target: "_blank" }), here)).toBeNull();
    expect(leaveDestination(click, link("/export.csv", { download: true }), here)).toBeNull();
    expect(leaveDestination(click, link("mailto:hello@example.com"), here)).toBeNull();
    expect(leaveDestination(click, link("tel:+255712345678"), here)).toBeNull();
  });

  it("ignores clicks that are not on a link, or that something else already handled", () => {
    expect(leaveDestination(click, null, here)).toBeNull();
    expect(leaveDestination({ ...click, defaultPrevented: true }, link("/admin/orders"), here)).toBeNull();
  });

  it("treats target _self as this tab", () => {
    expect(leaveDestination(click, link("/admin/orders", { target: "_self" }), here)).toBe("http://127.0.0.1:3015/admin/orders");
  });
});
