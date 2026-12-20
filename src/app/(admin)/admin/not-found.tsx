"use client";
import { adminTitle } from "@/lib/admin/page-title";
import Link from "@/components/ui/LoadingLink";
import { AdminRecovery } from "@/components/admin/AdminShell";
import { AdminState } from "@/components/admin/AdminState";
import { useLocale } from "@/lib/i18n/client";
export default function NotFound() {
  const { t } = useLocale();
  return <>
    <title>{adminTitle(t.meta.notFoundTitle)} · Jojo Usafi Admin</title>
    <meta name="robots" content="noindex"/>
    <AdminRecovery>
      <AdminState cardless heading="h1" icon="search" title={adminTitle(t.recovery.adminMissingTitle)} body={t.recovery.adminMissingBody} action={<Link href="/admin" className="admin-link-button">{t.recovery.adminHome}</Link>}/>
    </AdminRecovery>
  </>;
}
