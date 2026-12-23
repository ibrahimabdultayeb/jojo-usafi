import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { fill, getDictionary, localePath, type Locale } from "@/lib/i18n";
import { whatsappHref } from "@/lib/contact-links";
import { formatPhoneE164 } from "@/lib/domain/phone";
import { formatAmount } from "@/lib/format";
import { site } from "@/lib/site";
import type { Contact } from "@/lib/contact";

/** The real ContactView, its imports supplied (same loader as views/home-sections.test.ts). */
type Component = (props: Record<string, unknown>) => React.ReactNode;
function loadSource(path: string, modules: Record<string, unknown>): Record<string, Component> {
  const code = ts.transpileModule(readFileSync(path, "utf8"), {
    compilerOptions: { esModuleInterop: false, jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  new Function("require", "exports", "React", code)((id: string) => {
    if (!(id in modules)) throw new Error("Unexpected dependency: " + id);
    return modules[id];
  }, exports, React);
  return exports;
}
const parts = loadSource("src/components/support/SupportParts.tsx", { "@/lib/format": { formatAmount }, "@/lib/site": { site } });
const passThrough = (tag: string): Component => function Fixture({ children, title, id }) {
  return React.createElement(tag, { "data-fold": title as string | undefined, id: id as string | undefined }, children as React.ReactNode);
};

const unset: Contact = {
  whatsappNumber: "255700000000", phone: "+255 700 000 000", email: "hello@jojousafi.co.tz", addressLine: "Dar es Salaam, Tanzania",
  socials: { Instagram: null, Facebook: null, TikTok: null },
  placeholder: { whatsapp: true, phone: true, email: true, address: true },
};
const set: Contact = {
  ...unset, whatsappNumber: "255700100200", phone: "+255700100200", email: "test@example.test",
  placeholder: { whatsapp: false, phone: false, email: false, address: true },
};

async function render(contact: Contact, locale: Locale) {
  const view = loadSource("src/views/ContactView.tsx", {
    "@/components/checkout/KeepFieldVisible": { KeepFieldVisible: () => null },
    "@/components/ui/Breadcrumbs": { Breadcrumbs: () => React.createElement("nav", { className: "storefront-breadcrumbs" }) },
    "@/components/checkout/ReportIssue": { ReportIssue: () => React.createElement("section", { id: "report" }) },
    "@/components/layout/SocialLinks": { SocialLinks: () => null },
    "@/components/support/SupportParts": parts,
    "@/components/ui/Icon": { Icon: () => null },
    "@/components/ui/MobileDisclosure": { MobileDisclosure: passThrough("div") },
    "@/components/ui/WhatsAppIcon": { WhatsAppIcon: () => null },
    "@/lib/i18n": { fill, getDictionary, localePath },
    "@/components/ui/LoadingLink": { default: ({ children, href, className }: { children: React.ReactNode; href: string; className?: string }) => React.createElement("a", { href, className }, children) },
    "@/lib/commerce/checkout": { getCheckoutZones: async () => [{ slug: "sinza", name: "Sinza", feeTzs: 4000, freeDelivery: false }] },
    "@/lib/contact": { getContact: async () => contact, whatsappHref },
    "@/lib/domain/phone": { formatPhoneE164 },
    "./support-pages.css": {},
  });
  return renderToStaticMarkup(await view.ContactView({ locale }) as React.ReactElement);
}
/** The phones-and-tablets list (the first .sp-card-list block). */
const phoneList = (html: string) => html.slice(html.indexOf("sp-card sp-card-list"), html.indexOf("sp-socials"));

describe.each(["en", "sw"] as const)("Contact (%s), redesign below 1024 px", locale => {
  const t = getDictionary(locale);

  it("without contact numbers: no WhatsApp, no Call, no Email; says so, and still offers Track Your Order", async () => {
    const list = phoneList(await render(unset, locale));
    expect(list).not.toMatch(/wa\.me|tel:|mailto:/);
    expect(list).toContain(t.contact.pendingTitle);
    expect(list).toContain(`href="${localePath(locale, "/track-order")}"`);
  });

  it("with real numbers: WhatsApp and Call (and Email) rows, as links to the real numbers", async () => {
    const list = phoneList(await render(set, locale));
    expect(list).toContain("https://wa.me/255700100200");
    expect(list).toContain('href="tel:+255700100200"');
    expect(list).toContain("+255 700 100 200"); // shown readable
    expect(list).not.toContain(">+255700100200<");
    expect(list).toContain('href="mailto:test@example.test"');
    expect(list).not.toContain(t.contact.pendingTitle);
    // One list style: every way to reach the shop is a row.
    expect(list.match(/class="sp-row"/g)).toHaveLength(4);
  });

  it("report, delivery areas and returns fold in one card, in that order, and #report exists", async () => {
    const html = await render(set, locale);
    const folds = [...html.matchAll(/data-fold="([^"]+)"/g)].map(m => m[1]);
    expect(folds).toEqual([t.issue.title, t.contact.areaTitle, t.returns.title]);
    expect(html).toContain('id="report"');
    expect(html).toContain('href="#report"');
    expect(html).toContain('id="delivery-areas"');
    expect(html).toContain('id="returns"');
  });

  it("no breadcrumb on phones: it sits in a laptop-only wrapper", async () => {
    expect(await render(unset, locale)).toMatch(/<div class="max-lg:hidden"><nav class="storefront-breadcrumbs">/);
  });
});
