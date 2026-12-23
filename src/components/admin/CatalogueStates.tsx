"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "@/components/ui/LoadingLink";
import { useAdminLocaleValue as useLocale } from "@/components/admin/AdminLocale";
import { AdminState, AdminLoadingState } from "./AdminState";
import { Button } from "./ui";

export function CatalogueForbidden({ signedOut = false }: { signedOut?: boolean }) {
  const { t } = useLocale();
  const copy = t.adminCatalogue;
  return <AdminState icon="security" title={signedOut ? copy.signedOutTitle : copy.forbiddenTitle} body={signedOut ? copy.signedOutBody : copy.forbiddenBody}
    action={<Link href={signedOut ? "/admin/sign-in" : "/admin"} className="admin-link-button admin-link-secondary">{signedOut ? copy.signIn : copy.back}</Link>}/>;
}

export function CatalogueRecovery({ reset }: { reset: () => void }) {
  const { t } = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const copy = t.adminCatalogue;
  return <AdminState cardless heading="h1" icon="error" tone="error" title={copy.errorTitle} body={copy.errorBody}
    action={<><Button busy={pending} onClick={() => startTransition(() => { router.refresh(); reset(); })}>{copy.retry}</Button>
      <Link href="/admin" className="admin-link-button admin-link-secondary">{copy.back}</Link></>}/>;
}

export function CatalogueLoading() {
  const { t } = useLocale();
  return <AdminLoadingState label={t.adminCatalogue.loading}/>;
}

export function CatalogueEmpty({ mode, filtered, clear }: { mode: "inventory" | "media" | "products"; filtered: boolean; clear: () => void }) {
  const { t } = useLocale();
  const copy = t.adminCatalogue;
  return <AdminState icon={filtered ? "search" : mode === "media" ? "mediaLibrary" : mode}
    title={filtered ? copy.filteredTitle : mode === "media" ? copy.mediaEmpty : copy.inventoryEmpty}
    body={filtered ? copy.filteredBody : copy.emptyBody}
    action={filtered ? <Button variant="secondary" onClick={clear}>{copy.clear}</Button>
      : <Link href={mode === "products" ? "/admin/more/catalogue-sync" : "/admin/products"} className="admin-link-button admin-link-secondary">{copy.viewCatalogue}</Link>}/>;
}
