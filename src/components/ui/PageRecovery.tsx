"use client";
import { getDictionary } from "@/lib/i18n";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { PendingContent } from "./Loader";
import { RecoverySurface } from "./RecoverySurface";

/** Retry without exposing the exception or depending on the failed data. */
export function PageRecovery({ reset, sw = false }: { reset: () => void; sw?: boolean }) {
  const locale = sw ? "sw" : "en";
  const t = getDictionary(locale);
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const retry = () => startTransition(() => { router.refresh(); reset(); });
  return <RecoverySurface locale={locale} error action={
    <button type="button" disabled={pending} aria-busy={pending} onClick={retry} className="recovery-primary">
      <PendingContent pending={pending}>{t.recovery.retry}</PendingContent>
    </button>
  }/>;
}
