"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { displayProduct, SKU_BATCH, type ShelfPage } from "./shelf";
import type { Product } from "./types";

export type ShelfStatus = "ready" | "loading" | "slow" | "offline" | "failed";
type Result = { key: string; status: ShelfStatus; products: Product[] };
const empty: Product[] = [];

export function skuRequest(skus: readonly string[], mode: "packs" | "suggestions" = "packs") {
  const params = new URLSearchParams({ mode });
  for (const sku of skus) params.append("sku", sku);
  return skus.length ? params.toString() : null;
}

async function page(params: URLSearchParams, signal: AbortSignal) {
  const response = await fetch("/api/shelf?" + params, { signal });
  if (!response.ok) throw new Error("Shelf unavailable");
  const data: ShelfPage = await response.json();
  if (!Array.isArray(data?.products) || typeof data.more !== "boolean" ||
      (data.more && !data.products.length) || data.products.some(p =>
        !p?.sku || !p.slug || !Number.isFinite(p.price) || !Number.isFinite(p.stockQty) ||
        typeof p.inStock !== "boolean")) throw new Error("Invalid shelf");
  return { products: data.products.map(displayProduct), more: data.more };
}

async function load(key: string, signal: AbortSignal) {
  const params = new URLSearchParams(key);
  const products: Product[] = [];
  if (params.get("mode") === "packs") {
    const skus = params.getAll("sku");
    // Publish the entire saved cart atomically, including on retry.
    for (let i = 0; i < skus.length; i += SKU_BATCH) {
      const batch = new URLSearchParams(skuRequest(skus.slice(i, i + SKU_BATCH))!);
      products.push(...(await page(batch, signal)).products);
    }
    return products;
  }
  const offset = Number(params.get("offset"));
  for (;;) {
    params.set("offset", String(offset + products.length));
    const result = await page(params, signal);
    products.push(...result.products);
    if (!result.more) return products;
  }
}

/** Load a whole shelf for a request key. Search then filters it locally. */
export function useShelf(key: string | null) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result>();
  const loaded = useRef<Result | undefined>(undefined);
  useEffect(() => {
    if (!key) {
      loaded.current = undefined;
      setResult(undefined);
      return;
    }
    // Reuse a finished request if an intervening lookup was interrupted.
    if (loaded.current?.key === key) {
      setResult(loaded.current);
      return;
    }
    const controller = new AbortController();
    let active = true;
    function progress(status: ShelfStatus) {
      if (active && key) setResult({ key, status, products: empty });
    }
    progress("loading");
    const slow = setTimeout(() => progress("slow"), 1000);
    const timeout = setTimeout(() => controller.abort(), 15000);
    function retryOnline() { setAttempt(n => n + 1); }
    load(key, controller.signal).then(products => {
      if (!active) return;
      loaded.current = { key, products, status: "ready" };
      setResult(loaded.current);
    }).catch(() => {
      if (!active) return;
      progress(navigator.onLine ? "failed" : "offline");
      window.addEventListener("online", retryOnline, { once: true });
    }).finally(() => { clearTimeout(slow); clearTimeout(timeout); });
    return () => {
      active = false;
      clearTimeout(slow);
      clearTimeout(timeout);
      controller.abort();
      window.removeEventListener("online", retryOnline);
    };
  }, [key, attempt]);

  const current = result?.key === key ? result : undefined;
  const status: ShelfStatus = key ? current?.status ?? "loading" : "ready";
  const retry = useCallback(() => setAttempt(n => n + 1), []);
  return { status, products: current?.products ?? empty, retry };
}

export function useCartSuggestions(skus: readonly string[]) {
  return useShelf(skuRequest(skus.slice(0, SKU_BATCH), "suggestions"));
}
