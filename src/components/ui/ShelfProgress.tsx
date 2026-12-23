"use client";

import { useLocale } from "@/lib/i18n/client";
import type { ShelfStatus } from "@/lib/catalogue/use-shelf";
import { InlineLoader } from "./Loader";

export function ShelfProgress({ status, retry, label }: {
  status: ShelfStatus; retry: () => void; label?: string;
}) {
  const { t } = useLocale();
  if (status === "ready") return null;
  const error = status === "offline" || status === "failed";
  return <div role="status" data-shelf={status}
    className="flex min-h-16 flex-wrap items-center justify-center gap-2 px-3 py-2 text-center text-sm font-bold text-slate-800">
    {!error && <InlineLoader />}
    <span>{status === "offline" ? t.shop.offline : status === "failed" ? t.shop.shelfFailed :
      status === "slow" ? t.shop.shelfSlow : label ?? t.shop.paging.loading}</span>
    {error && <button type="button" className="min-h-11 px-2 text-brand-800 underline" onClick={retry}>{t.shop.retry}</button>}
  </div>;
}
