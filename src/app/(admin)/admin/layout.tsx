import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import localFont from "next/font/local";
import "../../globals.css";
import "./admin.css";
import "./admin-motion.css";
import { countOpenIssues } from "@/lib/admin/issues";
import { getNewOrderCount, readTile } from "@/lib/admin/orders";
import { AdminBackground } from "@/components/admin/AdminBackground";
import { AdminShell } from "@/components/admin/AdminShell";
import { StaffDeviceMark } from "@/components/admin/StaffDeviceMark";
import { AdminLoadingState } from "@/components/admin/AdminState";
import { AdminLocaleProvider } from "@/components/admin/AdminLocale";
import { currentStaff } from "@/lib/admin/authorize";
import { adminLocale } from "@/lib/admin/locale";
import { getDictionary, localeTag, type Locale } from "@/lib/i18n";

/**
 * The admin dashboard's own root layout.
 *
 * Admin sits outside the localized route tree — it is English-first in V1 (see
 * docs/DECISIONS.md) — so it never becomes `/en/admin`. It has its own font, shell and design tokens.
 *
 * `src/middleware.ts` matches `/admin` only, refreshes the Supabase session
 * cookies so a signed-in staff member is not quietly logged out mid-shift, and
 * sends anybody who is not signed in to `/admin/sign-in`. It is not the
 * authorization boundary — Row Level Security is, and every write additionally
 * passes `authorize()` first.
 *
 * The identity in the frame is read here, once, and passed down: the shell is a
 * client component and must not be able to ask the database who it is.
 */

// Plus Jakarta Sans, Latin variable (Fontsource 5.3.1). See fonts/OFL.txt.
const jakarta = localFont({
  src: "./fonts/plus-jakarta-sans-latin-wght-normal.woff2",
  display: "swap",
  adjustFontFallback: "Arial",
  weight: "200 800",
});

// Arial's adjusted line metrics still wrap amounts and translated labels differently.
// Supply the common glyphs in the first HTML response, ahead of the adjusted system
// fallback. The full Latin face remains first, preloaded and cached by next/font.
// Only static, base64-encoded bytes from the bundled OFL subset enter this script.
const initial = readFileSync(join(process.cwd(), "src/app/(admin)/admin/fonts/initial.woff2")).toString("base64");
const bootstrap = `if (window.FontFace) {
  const bytes = Uint8Array.from(atob("${initial}"), c => c.charCodeAt(0));
  document.fonts.add(new FontFace("Jakarta Initial", bytes, { weight: "200 800" }));
}`;
const [primary, ...fallback] = jakarta.style.fontFamily.split(",");
const adminType = {
  "--font-admin": [primary, '"Jakarta Initial"', ...fallback].join(", "),
} as React.CSSProperties;

export const metadata: Metadata = {
  title: { default: "Jojo Usafi Admin", template: "%s · Jojo Usafi Admin" },
  // The shop's back office is never indexed.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Matches the navy phone header (theme B · Navy rail, --admin-rail-solid).
  themeColor: "#0E2A5C",
};

async function AdminFrame({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const staff = await currentStaff();
  const [newOrders, openIssues] = staff
    ? await Promise.all([readTile(getNewOrderCount), readTile(countOpenIssues)]) : [null, null];
  const initialCollapsed = (await cookies()).get("jojo_admin_sidebar_collapsed")?.value === "true";
  return <AdminLocaleProvider locale={locale}>
    {staff && <StaffDeviceMark />}
    <AdminShell staff={staff && { name: staff.name, role: staff.role }} newOrders={newOrders ?? undefined} openIssues={openIssues ?? undefined} initialCollapsed={initialCollapsed}>{children}</AdminShell>
  </AdminLocaleProvider>;
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // The document declares the admin's language (ADMIN-I18N), chosen with ?lang= and remembered.
  const locale = await adminLocale();
  return (
    <html lang={localeTag[locale]} style={adminType}>
      <head><script dangerouslySetInnerHTML={{ __html: bootstrap }} /></head>
      <body className="admin-root antialiased">
        <AdminBackground />
        <Suspense fallback={<div className="admin-boot-state"><AdminLoadingState label={getDictionary(locale).admin.common.opening}/></div>}>
          <AdminFrame locale={locale}>{children}</AdminFrame>
        </Suspense>
      </body>
    </html>
  );
}
