"use client";

import { useSearchParams } from "next/navigation";

// Next observes native history updates. Keep client-side filtering instant while
// supporting deep links and back/forward without refetching the whole catalogue.
export function useListFilter(key: string, initial?: string) {
  const params = useSearchParams();
  const value = params ? params.get(key) : initial;
  function select(next: string) {
    const url = new URL(window.location.href);
    if (next === "all") url.searchParams.delete(key);
    else url.searchParams.set(key, next);
    if (url.href !== window.location.href) window.history.pushState(null, "", url.href);
  }
  return [value ?? "all", select] as const;
}
