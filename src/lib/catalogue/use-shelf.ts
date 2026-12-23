"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { displayProduct, SKU_BATCH, type ShelfPage } from "./shelf";
import type { Product } from "./types";

export type ShelfStatus = "ready" | "loading" | "slow" | "offline" | "failed";
type Result = { key: string; status: ShelfStatus; products: Product[]; complete: boolean };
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

async function load(key: string, target: number, previous: Product[], signal: AbortSignal) {
  const params = new URLSearchParams(key);
  if (params.get("mode") === "packs") {
    const skus = params.getAll("sku");
    const products: Product[] = [];
    // Publish the entire saved cart atomically, including on retry.
    for (let i = 0; i < skus.length; i += SKU_BATCH) {
      const batch = new URLSearchParams(skuRequest(skus.slice(i, i + SKU_BATCH))!);
      products.push(...(await page(batch, signal)).products);
    }
    return { products, complete: true };
  }
  const offset = Number(params.get("offset"));
  const products = previous.slice();
  let more = true;
  while (more && products.length < target) {
    params.set("offset", String(offset + products.length));
    const result = await page(params, signal);
    products.push(...result.products);
    more = result.more;
  }
  return { products, complete: !more };
}

/** A key is a request for a shelf, never a keystroke. The search panel
 * filters its first response locally. Shop retains earlier batches. */
export function useShelf(key: string | null, target = Infinity) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result>();
  const loaded = useRef<Result | undefined>(undefined);
  useEffect(() => {
    if (!key) {
      loaded.current = undefined;
      setResult(undefined);
      return;
    }
    const previous = loaded.current?.key === key ? loaded.current : undefined;
    if (previous && (previous.complete || previous.products.length >= target)) {
      setResult(previous);
      return;
    }
    const products = previous?.products ?? empty;
    const controller = new AbortController();
    let active = true;
    function progress(status: ShelfStatus) {
      if (active && key) setResult({ key, status, products, complete: false });
    }
    progress("loading");
    const slow = setTimeout(() => progress("slow"), 1000);
    const timeout = setTimeout(() => controller.abort(), 15000);
    function retryOnline() { setAttempt(n => n + 1); }
    load(key, target, products, controller.signal).then(data => {
      if (!active) return;
      loaded.current = { key, ...data, status: "ready" };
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
  }, [key, target, attempt]);

  const current = result?.key === key ? result : undefined;
  const ready = !key || current?.complete || (current && current.products.length >= target);
  const status: ShelfStatus = ready ? "ready" : current?.status === "ready" ? "loading" : current?.status ?? "loading";
  const retry = useCallback(() => setAttempt(n => n + 1), []);
  return { status, products: current?.products ?? empty, retry };
}

export function useCartSuggestions(skus: readonly string[]) {
  return useShelf(skuRequest(skus.slice(0, SKU_BATCH), "suggestions"));
}
