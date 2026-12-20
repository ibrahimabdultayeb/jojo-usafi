import { AdminPage } from "@/components/admin/AdminShell";
import { SyncManager } from "@/components/admin/sync/SyncManager";
import { getOpenConflicts, getSyncOverview } from "@/lib/sheets/status";
import { authorize } from "@/lib/admin/authorize";
import { AdminState } from "@/components/admin/AdminState";
import { adminLocale } from "@/lib/admin/locale";
import { getDictionary } from "@/lib/i18n";

export async function generateMetadata() {
  return { title: getDictionary(await adminLocale()).admin.sync.metaTitle };
}

export default async function CatalogueSyncPage() {
  const locale = await adminLocale();
  const dict = getDictionary(locale);
  const t = dict.admin.sync;
  const access = await authorize("catalogue.sync");
  if (!access.ok) return <AdminPage title={t.title}><AdminState icon="security" title={t.accessTitle} body={access.message}/></AdminPage>;
  const [overview, conflicts] = await Promise.all([
    getSyncOverview(),
    getOpenConflicts(),
  ]);

  return (
    <AdminPage
      title={t.title}
      subtitle={t.subtitle}
      back={{ href: "/admin/more", label: dict.admin.common.more }}
    >
      {/* The breakdown's own English/Kiswahili switch starts in the admin's language. */}
      <SyncManager initialSw={locale === "sw"} overview={overview} conflicts={conflicts} role={access.staff.role} />
    </AdminPage>
  );
}
