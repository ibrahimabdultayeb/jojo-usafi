"use client";

import { cartQuantityLimit } from "@/lib/cart-lines";
import { useCart } from "@/lib/cart";
import type { Product } from "@/lib/catalogue/types";
import { fill } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";
import { cardNote } from "./family-card";

/** Matches PAGE_QUANTITY_CAP in AddToCartControl: below it the quantity picker stops at the stock. */
const PICKER_CAP = 20;

/**
 * The stock note beside the price on phones and tablets: Sold Out, "✓ N In Cart",
 * "Only N left" or In Stock. Same rule as the shop card (`cardNote`), and it also says
 * "Only N left" whenever the quantity picker is capped by stock, so the cap is explained.
 * Laptops keep their own pill and note.
 */
export function PdpStockNote({ product }: { product: Product }) {
  const { t } = useLocale();
  const { quantityOf, hydrated } = useCart(product);
  const quantity = hydrated ? quantityOf(product.sku) : 0;
  // The card's stock rule; "In Cart" is the page's own (the card shows it in its quantity control).
  const stock = cardNote(product, t);
  const note = stock.kind !== "out" && quantity ? { kind: "cart", text: fill(t.mobileNav.inCart, { count: quantity }) } : stock;
  const limit = cartQuantityLimit(product);
  const capped = note.kind === "empty" && limit > 0 && limit < PICKER_CAP;
  const kind = capped ? "low" : note.kind === "empty" ? "ok" : note.kind;
  const text = capped ? fill(t.product.onlyLeft, { count: limit })
    : note.kind === "empty" ? t.product.inStock
    : note.kind === "cart" ? `✓ ${note.text}` : note.text;
  return <span data-pdp="note" data-kind={kind} className="pdp-note lg:hidden"
    aria-busy={!hydrated && kind !== "out"}>{hydrated || kind === "out" ? text : null}</span>;
}
