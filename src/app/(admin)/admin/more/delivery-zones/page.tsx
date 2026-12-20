import { Suspense } from "react";
import { AdminPage } from "@/components/admin/AdminShell";
import { ZonesManager } from "@/components/admin/zones/ZonesManager";
import { getAdminZones } from "@/lib/admin/orders";
import { currentStaff } from "@/lib/admin/authorize";
import { adminCopy } from "@/lib/admin/locale";

export async function generateMetadata() {
  return { title: (await adminCopy()).admin.zones.metaTitle };
}

export default async function AdminZonesPage() {
  const dict = await adminCopy();
  const t = dict.admin.zones;
  return (
    <AdminPage
      title={t.title}
      subtitle={t.subtitle}
      back={{ href: "/admin/more", label: dict.admin.common.more }}
    >
      <Suspense fallback={
        <div role="status" aria-label={t.loading} className="grid gap-3">
          <div className="ml-auto h-12 w-32 rounded-xl bg-slate-100" />
          <div className="h-36 sm:h-24 rounded-xl bg-slate-100" />
          <div className="h-36 rounded-xl bg-slate-100" />
        </div>
      }>
        <ZonesContent />
      </Suspense>
    </AdminPage>
  );
}

async function ZonesContent() {
  const [zones, staff] = await Promise.all([getAdminZones(), currentStaff()]);
  return <ZonesManager zones={zones} role={staff?.role ?? "order_staff"} />;
}
