import { Suspense } from "react";
import { AdminPage } from "@/components/admin/AdminShell";
import { ShopSettingsEditor } from "@/components/admin/settings/ShopSettingsEditor";
import { getShopSettings, launchGaps } from "@/lib/admin/settings";
import { currentStaff } from "@/lib/admin/authorize";

export const metadata = { title: "Store Settings" };

export default function AdminSettingsPage() {
  return (
    <AdminPage
      title="Store Settings"
      subtitle="The shop's own details, and how long an order holds stock."
      back={{ href: "/admin/more", label: "More" }}
    >
      <Suspense fallback={
        <div role="status" aria-label="Loading settings" className="grid gap-3">
          <div className="h-40 rounded-xl bg-slate-100" />
          <div className="h-72 rounded-xl bg-slate-100" />
          <div className="h-36 rounded-xl bg-slate-100" />
        </div>
      }>
        <SettingsContent />
      </Suspense>
    </AdminPage>
  );
}

async function SettingsContent() {
  const [settings, staff] = await Promise.all([getShopSettings(), currentStaff()]);
  return (
    <ShopSettingsEditor
      updatedAt={settings.updatedAt}
      business={settings.business}
      reservation={settings.reservation}
      gaps={launchGaps(settings)}
      role={staff?.role ?? "order_staff"}
    />
  );
}
