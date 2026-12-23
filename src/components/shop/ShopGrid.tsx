"use client";

import { createPortal } from "react-dom";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { replacePageUrl } from "@/lib/a11y/panel-history";
import { keepOnRotation } from "@/lib/a11y/rotation";
import { ProductGrid } from "@/components/product/ProductGrid";
import type { Product } from "@/lib/catalogue/types";
import { fill, type Locale } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";

import { SKU_BATCH as batch } from "@/lib/catalogue/shelf";
import { useShelf } from "@/lib/catalogue/use-shelf";
import { ShelfProgress } from "@/components/ui/ShelfProgress";
const desktop = () => matchMedia("(min-width: 1024px)").matches;
function subscribe(update: () => void) {
  const query = matchMedia("(min-width: 1024px)");
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}

export function ShopGrid({ products: initial, total, continuation, locale }: {
  products: Product[]; total: number; continuation: string; locale: Locale;
}) {
  const { t } = useLocale();
  const params = useSearchParams();
  const wide = useSyncExternalStore(subscribe, desktop, () => false);
  const page = Number(params.get("page"));
  const limit = wide ? total : Math.min(total, batch * (Number.isSafeInteger(page) && page > 0 ? page : 1));
  const remaining = Math.max(0, limit - initial.length);
  const extra = useShelf(remaining ? continuation : null, remaining);
  const products = useMemo(() => {
    const bySku = new Map(initial.map(p => [p.sku, p]));
    for (const product of extra.products) bySku.set(product.sku, product);
    return Array.from(bySku.values());
  }, [initial, extra.products]);
  const left = total - limit;
  const grid = useRef<HTMLDivElement>(null);
  const nextFocus = useRef<number | null>(null);
  const [toolbar, setToolbar] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const list = grid.current?.querySelector('[data-qa="product-grid"]');
    if (!list) return;
    return keepOnRotation(() => {
      if (!scrollY) return null;
      // Sample just left of centre so a two-column gutter cannot win.
      const hit = (dy: number) => document.elementFromPoint(innerWidth * 0.36, innerHeight / 2 + dy)?.closest(".product-tile");
      const card = hit(0) ?? hit(32);
      if (!card || !list.contains(card)) return null;
      const index = Array.prototype.indexOf.call(list.children, card) as number;
      return products[index]?.sku ?? null;
    }, sku => {
      const card = list.children[products.findIndex(p => p.sku === sku)];
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const top = Math.max(desktop() ? 80 : 128, (innerHeight - rect.height) / 2);
      window.scrollBy({ top: rect.top - top, behavior: "instant" });
    }, sku => {
      // Wide Shop shows every product. Carry enough batches back to mobile.
      const url = new URL(location.href);
      const needed = Math.ceil((products.findIndex(p => p.sku === sku) + 1) / batch);
      if (!desktop() && needed > (Number(url.searchParams.get("page")) || 1)) {
        url.searchParams.set("page", String(needed));
        replacePageUrl(url, { shopEntry: history.state?.shopEntry });
      }
    });
  }, [products]);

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
    if (nextFocus.current === null || products.length <= nextFocus.current) return;
    grid.current?.querySelectorAll<HTMLElement>(".product-card-title-link")[nextFocus.current]?.focus({ preventScroll: true });
    nextFocus.current = null;
  }, [limit, products.length]);

  return <div ref={grid}>
    <ProductGrid products={products.slice(0, limit)} locale={locale} priorityCount={6} shop />
    <ShelfProgress status={extra.status} retry={extra.retry} />
    {left > 0 && extra.status === "ready" && <button type="button" className="mt-6 min-h-12 w-full rounded-full bg-slate-900 px-3 font-bold text-white lg:hidden"
      onClick={() => {
        const url = new URL(location.href);
        url.searchParams.set("page", String(limit / batch + 1));
        nextFocus.current = limit;
        history.replaceState({ shopEntry: history.state?.shopEntry }, "", url);
      }}>{fill(t.shop.more, { count: left })}</button>}
    {toolbar && !wide && createPortal(<button type="button" aria-label={t.shop.top}
      className="-order-1 grid size-11 shrink-0 place-items-center rounded-full bg-slate-900 text-white shadow-lg"
      onClick={() => {
        document.querySelector<HTMLElement>(".shop-shell h1")?.focus({ preventScroll: true });
        const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.hasAttribute("data-showroom-reduced");
        window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
      }}>
      <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12l7-7 7 7M12 5v15" /></svg>
    </button>, toolbar)}
  </div>;
}
