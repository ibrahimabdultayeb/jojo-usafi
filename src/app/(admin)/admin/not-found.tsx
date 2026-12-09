"use client";
import Link from "@/components/ui/LoadingLink";
import { AdminState } from "@/components/admin/AdminState";
import { useLocale } from "@/lib/i18n/client";
export default function NotFound() {
  const { t } = useLocale();
  return <>
    <title>{t.meta.notFoundTitle} · Jojo Usafi Admin</title>
    <meta name="robots" content="noindex"/>
    <AdminState cardless heading="h1" icon="search" title={t.recovery.adminMissingTitle} body={t.recovery.adminMissingBody} action={<Link href="/admin" className="admin-link-button">{t.recovery.adminHome}</Link>}/>
  </>;
}
