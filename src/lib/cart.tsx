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
import { useCatalogue } from "./catalogue/CatalogueContext";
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
  hydrated: boolean;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  quantityOf: (sku: string) => number;
  add: (sku: string, quantity?: number) => void;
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
  // The cart stores SKUs; the catalogue turns them back into products to draw.
  const { productsBySku } = useCatalogue();
  const [lines, setLines] = useState<CartLine[]>([]);
  const previous = useRef<CartLine[] | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setLines(readStored());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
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
  }, [lines, hydrated, productsBySku]);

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

  const add = useCallback((sku: string, quantity = 1) => {
    const product = productsBySku.get(sku);
    if (!product || !Number.isFinite(quantity) || quantity < 1) return;
    const limit = cartQuantityLimit(product);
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
      count: items.reduce((sum, i) => sum + i.quantity, 0),
      subtotal: items.reduce((sum, i) => sum + i.lineTotal, 0),
      hydrated,
      openCart: () => setIsOpen(true),
      closeCart: () => setIsOpen(false),
      quantityOf: (sku: string) => lines.find((l) => l.sku === sku)?.quantity ?? 0,
      add,
      setQuantity,
      remove,
      // Clearing after a successful order is not a shopper removing items.
      clear: () => { previous.current = null; setLines([]); },
    };
  }, [lines, hydrated, add, setQuantity, remove, productsBySku]);
  const value = useMemo(() => ({ ...controls, isOpen }), [controls, isOpen]);

  return <CartContext.Provider value={value}>
    <ControlsContext.Provider value={controls}>{children}</ControlsContext.Provider>
  </CartContext.Provider>;
}

/** Product controls keep their subscription when only the drawer visibility changes. */
export function useCartControls(): CartControls {
  const controls = useContext(ControlsContext);
  if (!controls) throw new Error("useCartControls must be used inside a CartProvider");
  return controls;
}

export function useCart(): CartValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside a CartProvider");
  return ctx;
}
