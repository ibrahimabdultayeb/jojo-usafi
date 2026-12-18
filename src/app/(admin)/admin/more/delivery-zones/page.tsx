import { Suspense } from "react";
import { AdminPage } from "@/components/admin/AdminShell";
import { ZonesManager } from "@/components/admin/zones/ZonesManager";
import { getAdminZones } from "@/lib/admin/orders";
import { currentStaff } from "@/lib/admin/authorize";

export const metadata = { title: "Delivery zones" };

export default function AdminZonesPage() {
  return (
    <AdminPage
      title="Delivery zones"
      subtitle="The areas you deliver to, and what each one costs."
      back={{ href: "/admin/more", label: "More" }}
    >
      <Suspense fallback={
        <div role="status" aria-label="Loading delivery zones" className="grid gap-3">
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
