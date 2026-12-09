import type { Metadata } from "next";
import { getDictionary, localeAlternates, type Locale } from "@/lib/i18n";
import { utilityRobots, type UTILITY_PATHS } from "./robots-policy";

type UtilityPath = (typeof UTILITY_PATHS)[number];

const TITLE: Record<UtilityPath, "cartTitle" | "checkoutTitle" | "trackTitle"> = {
  "/cart": "cartTitle",
  "/checkout": "checkoutTitle",
  "/track-order": "trackTitle",
};

/**
 * Metadata for a utility shell (cart, checkout, track-order) in one language:
 * its title, self canonical + reciprocal hreflang, and an explicit `noindex`.
 * Every utility `page.tsx` exports exactly this, so the policy has one home.
 */
export function utilityPageMetadata(
  locale: Locale,
  path: UtilityPath,
  staging?: boolean,
): Metadata {
  return {
    title: getDictionary(locale).meta[TITLE[path]],
    alternates: localeAlternates(locale, path),
    robots: utilityRobots(staging),
  };
}
