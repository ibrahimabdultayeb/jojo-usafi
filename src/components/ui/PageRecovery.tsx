"use client";
import { getDictionary } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "@/components/ui/LoadingLink";
import { PendingContent } from "./Loader";
import { AdminState } from "@/components/admin/AdminState";
import { Button } from "@/components/admin/ui";
import { RecoverySurface } from "./RecoverySurface";

/** Retry without exposing the exception or depending on the failed data. */
export function PageRecovery({ reset, admin = false, sw = false }: { reset: () => void; admin?: boolean; sw?: boolean }) {
  const { locale: workspaceLocale } = useLocale();
  const locale = admin ? workspaceLocale : sw ? "sw" : "en";
  const t = getDictionary(locale);
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const retry = () => startTransition(() => { router.refresh(); reset(); });
  if (admin) return <AdminState cardless heading="h1" icon="sync" tone="error" title={t.recovery.adminTitle} body={t.recovery.adminBody} action={<>
    <Button busy={pending} onClick={retry}>{t.recovery.retry}</Button>
    <Link href="/admin" className="admin-link-button admin-link-secondary">{t.recovery.adminHome}</Link>
  </>}/>;
  return <RecoverySurface locale={locale} error action={
    <button type="button" disabled={pending} aria-busy={pending} onClick={retry} className="recovery-primary">
      <PendingContent pending={pending}>{t.recovery.retry}</PendingContent>
    </button>
  }/>;
}
