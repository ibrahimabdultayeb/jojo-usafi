import { createContext, useContext, useSyncExternalStore } from "react";
import type { CardDensity } from "@/components/product/family-card";
import { laptopQuery, type Band, type Rows } from "./preferences";

export const OfflineAction = createContext<((action: () => void) => void) | null>(null);
export const GridRows = createContext<Rows>({ phone: 2, tablet: 3, laptop: 4 });

// Match the CSS grid even when a classic scrollbar takes space from innerWidth.
let queries: [MediaQueryList, MediaQueryList] | undefined;
function breakpoints() {
  return queries ??= [matchMedia("(min-width: 600px)"), matchMedia(laptopQuery)];
}
function currentBand(): Band {
  const [tablet, laptop] = breakpoints();
  return laptop.matches ? "laptop" : tablet.matches ? "tablet" : "phone";
}
function subscribe(update: () => void) {
  const media = breakpoints();
  media.forEach(query => query.addEventListener("change", update));
  return () => media.forEach(query => query.removeEventListener("change", update));
}

export const shopLayout = { current: currentBand, subscribe };

// Start with regular cards for crawlable size links, even when script is off.
export function useCardDensity(): CardDensity {
  const rows = useContext(GridRows);
  const band = useSyncExternalStore(subscribe, currentBand, () => null);
  if (!band) return "regular";
  if (band === "phone") return rows.phone === 1 ? "list" : "regular";
  return (band === "tablet" ? rows.tablet === 4 : rows.laptop === 5) ? "compact" : "regular";
}
