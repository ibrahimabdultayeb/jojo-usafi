import { Suspense } from "react";
import { AdminPage } from "@/components/admin/AdminShell";
import { ShopSettingsEditor } from "@/components/admin/settings/ShopSettingsEditor";
import { getShopSettings, launchGaps } from "@/lib/admin/settings";
import { currentStaff } from "@/lib/admin/authorize";
import { adminCopy } from "@/lib/admin/locale";

export async function generateMetadata() {
  return { title: (await adminCopy()).admin.settings.title };
}

export default async function AdminSettingsPage() {
  const dict = await adminCopy();
  const t = dict.admin.settings;
  return (
    <AdminPage
      title={t.title}
      subtitle={t.subtitle}
      back={{ href: "/admin/more", label: dict.admin.common.more }}
    >
      <Suspense fallback={
        <div role="status" aria-label={t.loading} className="grid gap-3">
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
