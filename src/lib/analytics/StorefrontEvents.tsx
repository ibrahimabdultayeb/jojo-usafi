"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useCart } from "@/lib/cart";
import type { Product } from "@/lib/catalogue/types";
import { countsAsCheckout, flush, track } from "./tracker";

/** Mounted inside CartProvider: checkout counts only once the stored cart is known. */
export function StorefrontEvents() {
  const path = usePathname();
  const { items, hydrated } = useCart();
  const last = useRef("");
  // The checkout path this arrival was already decided for (null once the shopper leaves).
  const checkout = useRef<string | null>(null);
  useEffect(() => {
    window.addEventListener("pagehide", flush);
    return () => window.removeEventListener("pagehide", flush);
  }, []);
  useEffect(() => {
    if (last.current === path) return;
    last.current = path;
    const slug = path.match(/^\/(?:sw\/)?product\/([^/]+)$/)?.[1];
    if (!slug) track({ event: "page_view" });
  }, [path]);
  // Decide once per arrival, after the page view: an empty cart is a look, not a checkout.
  useEffect(() => {
    if (!countsAsCheckout(path, 1)) { checkout.current = null; return; }
    if (!hydrated || checkout.current === path) return;
    checkout.current = path;
    if (countsAsCheckout(path, items.length)) track({ event: "checkout_start" });
  }, [path, hydrated, items.length]);
  return null;
}

// The committed detail component already has the published SKU. Do not
// fetch a catalogue or count a missing / still-streaming product as a visit.
export function useProductVisit({ sku, slug }: Product) {
  const path = usePathname();
  const last = useRef("");
  useEffect(() => {
    if (last.current === path) return;
    last.current = path;
    if (path === "/product/" + slug || path === "/sw/product/" + slug) {
      track({ event: "page_view", sku });
      track({ event: "product_view", sku });
    }
  }, [path, sku, slug]);
}

// Only mounted when a shopper sees a committed search result, including zero.
export function SearchMeasured({ term, results }: { term: string | null; results: number }) {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    track({ event: "search", search_query: term, search_results: results });
  }, [term, results]);
  return null;
}
