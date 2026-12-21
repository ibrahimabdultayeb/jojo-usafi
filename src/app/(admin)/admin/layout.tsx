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
 * docs/DECISIONS.md) — so it never becomes `/en/admin`. It shares the
 * storefront's fonts and design tokens, but not its header, footer or WhatsApp
 * button.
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

const inter = localFont({ src: "../../../../public/showroom/manrope.woff2", variable: "--font-inter", display: "optional", weight: "200 800" });
const spaceGrotesk = localFont({ src: "../../../../public/showroom/archivo.woff2", variable: "--font-display", display: "optional", weight: "100 900" });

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
    <html lang={localeTag[locale]} className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body className="admin-root font-sans antialiased">
        <AdminBackground />
        <Suspense fallback={<div className="admin-boot-state"><AdminLoadingState label={getDictionary(locale).admin.common.opening}/></div>}>
          <AdminFrame locale={locale}>{children}</AdminFrame>
        </Suspense>
      </body>
    </html>
  );
}
