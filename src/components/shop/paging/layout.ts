import { createContext, useContext, useSyncExternalStore } from "react";
import type { CardDensity } from "@/components/product/family-card";
import type { Rows } from "./preferences";

export const OfflineAction = createContext<((action: () => void) => void) | null>(null);
export const GridRows = createContext<Rows>({ phone: 2, tablet: 3, laptop: 4 });
const width = () => window.innerWidth;
const serverWidth = () => 0;
function subscribe(update: () => void) {
  window.addEventListener("resize", update);
  return () => window.removeEventListener("resize", update);
}

// Start with regular cards for crawlable size links, even when script is off.
export function useCardDensity(): CardDensity {
  const rows = useContext(GridRows);
  const viewport = useSyncExternalStore(subscribe, width, serverWidth);
  if (!viewport) return "regular";
  if (viewport < 600) {
    if (rows.phone === 1) return "list";
    return viewport >= 360 && rows.phone === 3 ? "compact" : "regular";
  }
  return (viewport < 1024 ? rows.tablet === 4 : rows.laptop === 5) ? "compact" : "regular";
}
