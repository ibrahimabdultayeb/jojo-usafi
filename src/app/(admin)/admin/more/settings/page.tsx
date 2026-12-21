import { Suspense } from "react";
import { AdminRouteSkeleton } from "@/components/admin/AdminState";
import { StoreSettings } from "@/components/admin/settings/StoreSettings";
import { getOpeningHours } from "@/lib/admin/order-speed-reader";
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
  const [settings, staff, schedule] = await Promise.all([getShopSettings(), currentStaff(), getOpeningHours()]);
  return (
    <StoreSettings
      updatedAt={settings.updatedAt}
      hours={schedule && schedule.version === settings.updatedAt ? schedule.hours : null}
      business={settings.business}
      reservation={settings.reservation}
      gaps={launchGaps(settings)}
      role={staff?.role ?? "order_staff"}
    />
  );
}
