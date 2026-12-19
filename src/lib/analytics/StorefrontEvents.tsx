"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useCatalogue } from "@/lib/catalogue/CatalogueContext";
import { flush, track } from "./tracker";

export function StorefrontEvents() {
  const path = usePathname();
  const { products } = useCatalogue();
  const last = useRef("");
  useEffect(() => {
    window.addEventListener("pagehide", flush);
    return () => window.removeEventListener("pagehide", flush);
  }, []);
  useEffect(() => {
    if (last.current === path) return;
    last.current = path;
    const slug = path.match(/^\/(?:sw\/)?product\/([^/]+)$/)?.[1];
    const sku = slug && products.find(p => p.slug === slug)?.sku;
    if (slug && !sku) return;
    track({ event: "page_view", sku });
    if (sku) track({ event: "product_view", sku });
    if (/^\/(sw\/)?checkout$/.test(path)) track({ event: "checkout_start" });
  }, [path, products]);
  return null;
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
