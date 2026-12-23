"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { track } from "./analytics/tracker";
import { skuRequest, useShelf, type ShelfStatus } from "./catalogue/use-shelf";
import type { CartLine, Product } from "./catalogue/types";
import { MAX_PER_LINE, normalizeCartLines, cartQuantityLimit } from "./cart-lines";

/** SKU-only persistence; live checkout remains authoritative for prices and stock. */
const STORAGE_KEY = "jojo-usafi.cart.v1";

export interface CartItem {
  product: Product;
  quantity: number;
  lineTotal: number;
}

interface CartValue {
  lines: CartLine[];
  items: CartItem[];
  count: number;
  subtotal: number;
  storageReady: boolean;
  hydrated: boolean;
  status: ShelfStatus;
  retry: () => void;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  quantityOf: (sku: string) => number;
  add: (sku: string, quantity?: number, product?: Product) => void;
  setQuantity: (sku: string, quantity: number) => void;
  remove: (sku: string) => void;
  clear: () => void;
}

type CartControls = Omit<CartValue, "isOpen">;
const ControlsContext = createContext<CartControls | null>(null);
const CartContext = createContext<CartValue | null>(null);

function readStored(): CartLine[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return normalizeCartLines(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  // Freeze just the initial lookup. A late response supplies product details,
  // never quantities, so it cannot undo Add, remove or a completed order.
  const [request, setRequest] = useState<string | null>(null);
  const saved = useShelf(request);
  const [added, setAdded] = useState(() => new Map<string, Product>());
  const productsBySku = useMemo(() => {
    const map = new Map(saved.products.map(p => [p.sku, p]));
    for (const [sku, product] of added) map.set(sku, product);
    return map;
  }, [saved.products, added]);
  const [lines, setLines] = useState<CartLine[]>([]);
  const previous = useRef<CartLine[] | null>(null);
  const [storageReady, setStorageReady] = useState(false);
  const hydrated = storageReady && (saved.status === "ready" || !lines.length);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const stored = readStored();
    setLines(stored);
    // Ignore damaged identities in this lookup only. The server rechecks
    // every SKU with domain/sku before reading the catalogue.
    setRequest(skuRequest(stored.map(l => l.sku).filter(s => /^[A-Z0-9][A-Z0-9._-]{1,47}$/.test(s))));
    setStorageReady(true);
  }, []);

  useEffect(() => {
    // A price lookup is not a cart edit. Avoid a second storage write when
    // details arrive, including if another tab has changed storage meanwhile.
    if (!storageReady || previous.current === lines) return;
    // Compare committed state, never run side effects in React state updaters.
    if (previous.current) {
      const delta = new Map(previous.current.map(l => [l.sku, -l.quantity]));
      for (const line of lines) delta.set(line.sku, (delta.get(line.sku) ?? 0) + line.quantity);
      for (const [sku, change] of delta) {
        if (change && productsBySku.has(sku)) track({
          event: change > 0 ? "cart_add" : "cart_remove", sku, quantity: Math.abs(change),
        });
      }
    }
    previous.current = lines;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // A full or blocked storage quota must never break the storefront.
    }
  }, [lines, storageReady, productsBySku]);

  const setQuantity = useCallback((sku: string, quantity: number) => {
    if (!Number.isFinite(quantity) || !sku.trim()) return;
    setLines((current) => {
      const next = Math.max(0, Math.min(MAX_PER_LINE, Math.round(quantity)));
      if (next === 0) return current.filter((l) => l.sku !== sku);
      if (current.some((l) => l.sku === sku)) {
        return current.map((l) => (l.sku === sku ? { ...l, quantity: next } : l));
      }
      return [...current, { sku, quantity: next }];
    });
  }, []);

  const add = useCallback((sku: string, quantity = 1, visible?: Product) => {
    const product = visible?.sku === sku ? visible : productsBySku.get(sku);
    if (!product || !Number.isFinite(quantity) || quantity < 1) return;
    const limit = cartQuantityLimit(product);
    if (visible && limit) setAdded(current => current.get(sku) === product ? current : new Map(current).set(sku, product));
    setLines((current) => {
      const existing = current.find((line) => line.sku === sku);
      if ((existing?.quantity ?? 0) >= limit) return current;
      const next = Math.min(limit, (existing?.quantity ?? 0) + Math.floor(quantity));
      return existing
        ? current.map((line) => line.sku === sku ? { ...line, quantity: next } : line)
        : [...current, { sku, quantity: next }];
    });
  }, [productsBySku]);

  const remove = useCallback((sku: string) => {
    setLines((current) => current.filter((l) => l.sku !== sku));
  }, []);

  const controls = useMemo<CartControls>(() => {
    const items: CartItem[] = lines.flatMap((line) => {
      const product = productsBySku.get(line.sku);
      if (!product) return [];
      return [{ product, quantity: line.quantity, lineTotal: product.price * line.quantity }];
    });

    return {
      lines,
      items,
      count: (hydrated ? items : lines).reduce((sum, i) => sum + i.quantity, 0),
      subtotal: items.reduce((sum, i) => sum + i.lineTotal, 0),
      hydrated,
      storageReady,
      status: saved.status,
      retry: saved.retry,
      openCart: () => setIsOpen(true),
      closeCart: () => setIsOpen(false),
      quantityOf: (sku: string) => lines.find((l) => l.sku === sku)?.quantity ?? 0,
      add,
      setQuantity,
      remove,
      // Clearing after a successful order is not a shopper removing items.
      clear: () => { previous.current = null; setLines([]); },
    };
  }, [lines, hydrated, storageReady, saved.status, saved.retry, add, setQuantity, remove, productsBySku]);
  const value = useMemo(() => ({ ...controls, isOpen }), [controls, isOpen]);

  return <CartContext.Provider value={value}>
    <ControlsContext.Provider value={controls}>{children}</ControlsContext.Provider>
  </CartContext.Provider>;
}

/** Product controls keep their subscription when only the drawer visibility changes. */
export function useCartControls(visible?: Product): CartControls {
  const controls = useContext(ControlsContext);
  if (!controls) throw new Error("useCartControls must be used inside a CartProvider");
  return bindProduct(controls, visible);
}

export function useCart(visible?: Product): CartValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside a CartProvider");
  return bindProduct(ctx, visible);
}

function bindProduct<T extends CartControls>(ctx: T, visible?: Product): T {
  if (!visible) return ctx;
  return { ...ctx, hydrated: ctx.storageReady, add: (sku: string, quantity?: number) => ctx.add(sku, quantity, visible) };
}
