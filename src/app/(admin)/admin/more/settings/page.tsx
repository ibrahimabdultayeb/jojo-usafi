import { Suspense } from "react";
import { AdminRouteSkeleton } from "@/components/admin/AdminState";
import { StoreSettings } from "@/components/admin/settings/StoreSettings";
import { getShopSettings, launchGaps } from "@/lib/admin/settings";
import { currentStaff } from "@/lib/admin/authorize";
import { adminCopy } from "@/lib/admin/locale";

export async function generateMetadata() {
  return { title: (await adminCopy()).admin.settings.title };
}

/** Store Settings (ADMIN-UI W3): header, section list and the one Save bar live in StoreSettings. */
export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<AdminRouteSkeleton shape="editor" />}>
      <SettingsContent />
    </Suspense>
  );
}

async function SettingsContent() {
  const [settings, staff] = await Promise.all([getShopSettings(), currentStaff()]);
  return (
    <StoreSettings
      updatedAt={settings.updatedAt}
      hours={settings.hours}
      business={settings.business}
      reservation={settings.reservation}
      gaps={launchGaps(settings)}
      role={staff?.role ?? "order_staff"}
    />
  );
}
