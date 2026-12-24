import Link from "next/link";
import type { ComponentProps, ComponentType } from "react";
import { ArrowSwap } from "./ArrowSwap";
import { NeedMotif, type NeedTheme } from "@/components/home/NeedMotif";
import { shopCategories } from "@/components/shop/shop-categories";
import type { Category } from "@/lib/catalogue/types";
import type { Locale } from "@/lib/i18n";
import "@/components/home/need-themes.css";
import styles from "./CategoryTile.module.css";

/**
 * A category tile in the look of the desktop Shop By Need slides (owner, 23 Dec 2026): the
 * slide's blue gradient, the category's accent colour and glow, and its NeedMotif drawing,
 * cropped so it stays recognisable at tile size. No product photo. The whole tile is the link.
 *
 * Provider-free (the recovery pages render it when the root layout has failed).
 *   compact  menu and search, two columns down to a 276 px panel
 *   regular  Home (2 / 3 / 6 columns) and the recovery pages
 * Pages may set --category-tile-height on a parent to change the tile's height.
 */
export type CategoryTileSize = "compact" | "regular";
export type { NeedTheme as CategoryTheme };

/** Category slug (or "kitchen", the Kitchen collection) to its Shop By Need theme. */
const THEMES: Readonly<Record<string, NeedTheme>> = {
  "laundry-care": "laundry",
  kitchen: "kitchen",
  "washroom-and-surface-care": "washroom",
  housekeeping: "housekeeping",
  "personal-care": "personal",
  "vehicle-care": "vehicle",
};

/** The theme for a category. A category added later borrows Housekeeping's until it has its own. */
export function categoryTheme(category: string): NeedTheme {
  return Object.prototype.hasOwnProperty.call(THEMES, category) ? THEMES[category] : "housekeeping";
}

/** Which part of each 640 × 640 drawing a tile shows: one clear, well-placed motif. */
export const CATEGORY_TILE_CROPS: Readonly<Record<NeedTheme, string>> = {
  laundry: "150 150 340 340",     // the wave ribbon where it bends
  kitchen: "2 48 290 290",        // one whole citrus wheel
  washroom: "300 160 320 320",    // tiles, the bright diagonal and a sparkle
  housekeeping: "40 34 330 330",  // orbit lines with the two stars
  personal: "14 132 300 300",     // a cluster of four bubbles
  vehicle: "196 140 456 456",     // the wheel, its tread and a glint
};

export type CategoryTileLink = {
  /** Category slug, or "kitchen" for the Kitchen collection. */
  category: string;
  label: string;
  href: string;
  theme: NeedTheme;
};

/**
 * The shop's categories as tiles, in the owner's order, including the Kitchen collection
 * (shop-categories.ts). `shopHref` is the locale's /shop path. Pass only categories that
 * have products (as the menu and Home already filter Vehicle Care).
 */
export function categoryTileLinks(
  categories: readonly Category[], locale: Locale, kitchenAvailable: boolean, shopHref: string,
  ownerOrder?: readonly string[] | null,
): CategoryTileLink[] {
  return shopCategories(categories, locale, kitchenAvailable, ownerOrder).map(link => ({
    category: link.key,
    label: link.label,
    href: `${shopHref}?${link.filter}=${encodeURIComponent(link.key)}`,
    theme: categoryTheme(link.key),
  }));
}

export function CategoryTile({ category, label, href, size = "regular", onNavigate, linkComponent: TileLink = Link }: {
  /** Category slug, or "kitchen" for the Kitchen collection. */
  category: string;
  label: string;
  href: string;
  size?: CategoryTileSize;
  /** Panels can supply LoadingLink. The default has no storefront providers. */
  linkComponent?: ComponentType<ComponentProps<typeof Link>>;
  /** Called when the link navigates in the page (for example to close the menu). */
  onNavigate?: ComponentProps<typeof Link>["onNavigate"];
}) {
  const theme = categoryTheme(category);
  return (
    <TileLink href={href} onNavigate={onNavigate} className={styles.tile} data-size={size} data-theme={theme}
      data-category-tile="">
      <span className={styles.art} aria-hidden="true">
        <NeedMotif theme={theme} viewBox={CATEGORY_TILE_CROPS[theme]} className={styles.motif} />
      </span>
      <ArrowSwap trigger="tile" size={size === "compact" ? 16 : 20} className={styles.arrow} />
      <span className={styles.label}>{label}</span>
    </TileLink>
  );
}
