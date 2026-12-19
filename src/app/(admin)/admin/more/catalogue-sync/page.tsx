import { AdminPage } from "@/components/admin/AdminShell";
import { SyncManager } from "@/components/admin/sync/SyncManager";
import { getOpenConflicts, getSyncOverview } from "@/lib/sheets/status";
import { authorize } from "@/lib/admin/authorize";
import { AdminState } from "@/components/admin/AdminState";

export const metadata = { title: "Catalogue sync" };

export default async function CatalogueSyncPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const access = await authorize("catalogue.sync");
  if (!access.ok) return <AdminPage title="Catalogue sync"><AdminState icon="shield" title="Catalogue access required" body={access.message}/></AdminPage>;
  const [overview, conflicts] = await Promise.all([
    getSyncOverview(),
    getOpenConflicts(),
  ]);

  return (
    <AdminPage
      title="Catalogue sync"
      subtitle="Keeping the product sheet and Jojo Usafi saying the same thing."
      back={{ href: "/admin/more", label: "More" }}
    >
      <SyncManager initialSw={(await searchParams).lang === "sw"} overview={overview} conflicts={conflicts} role={access.staff.role} />
    </AdminPage>
  );
}
