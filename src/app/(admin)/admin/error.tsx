"use client";

import { AdminRecovery } from "@/components/admin/AdminShell";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { AdminState } from "@/components/admin/AdminState";
import { Button } from "@/components/admin/ui";
import Link from "@/components/ui/LoadingLink";
import { useLocale } from "@/lib/i18n/client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const { t } = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const retry = () => startTransition(() => { router.refresh(); reset(); });

  return <AdminRecovery>
    <AdminState cardless heading="h1" icon="error" tone="error" title={t.recovery.adminTitle} body={t.recovery.adminBody} action={<>
      <Button busy={pending} onClick={retry}>{t.recovery.retry}</Button>
      <Link href="/admin" className="admin-link-button admin-link-secondary">{t.recovery.adminHome}</Link>
    </>}/>
  </AdminRecovery>;
}
