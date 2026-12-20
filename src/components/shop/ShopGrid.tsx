"use client";

import { createPortal } from "react-dom";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ProductGrid } from "@/components/product/ProductGrid";
import type { Product } from "@/lib/catalogue/types";
import { fill, type Locale } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";

const batch = 24;
const desktop = () => matchMedia("(min-width: 1024px)").matches;
function subscribe(update: () => void) {
  const query = matchMedia("(min-width: 1024px)");
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}

export function ShopGrid({ products, locale }: { products: Product[]; locale: Locale }) {
  const { t } = useLocale();
  const params = useSearchParams();
  const wide = useSyncExternalStore(subscribe, desktop, () => false);
  const page = Number(params.get("page"));
  const limit = wide ? products.length : batch * (Number.isSafeInteger(page) && page > 0 ? page : 1);
  const left = products.length - limit;
  const grid = useRef<HTMLDivElement>(null);
  const nextFocus = useRef<number | null>(null);
  const [toolbar, setToolbar] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (wide) return;
    const update = () => setToolbar(scrollY >= innerHeight * 2
      ? grid.current?.closest(".shop-shell")?.querySelector<HTMLElement>(".shop-bar") ?? null
      : null);
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [wide]);

  useEffect(() => {
    if (nextFocus.current === null) return;
    grid.current?.querySelectorAll<HTMLElement>(".product-card-title-link")[nextFocus.current]?.focus({ preventScroll: true });
    nextFocus.current = null;
  }, [limit]);

  return <div ref={grid}>
    <ProductGrid products={products.slice(0, limit)} locale={locale} priorityCount={6} shop />
    {left > 0 && <button type="button" className="mt-6 min-h-12 w-full rounded-full bg-slate-900 px-3 font-bold text-white lg:hidden"
      onClick={() => {
        const url = new URL(location.href);
        url.searchParams.set("page", String(limit / batch + 1));
        nextFocus.current = limit;
        history.replaceState(null, "", url);
      }}>{fill(t.shop.more, { count: left })}</button>}
    {toolbar && !wide && createPortal(<button type="button" aria-label={t.shop.top}
      className="order-first grid size-11 shrink-0 place-items-center rounded-full bg-slate-900 text-white shadow-lg"
      onClick={() => {
        document.querySelector<HTMLElement>(".shop-shell h1")?.focus({ preventScroll: true });
        const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.hasAttribute("data-showroom-reduced");
        window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
      }}>
      <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12l7-7 7 7M12 5v15" /></svg>
    </button>, toolbar)}
  </div>;
}
