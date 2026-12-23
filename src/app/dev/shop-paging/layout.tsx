import type { ReactNode } from "react";
import "@/app/globals.css";
import "@/app/shop-tokens.css";
import "@/views/showroom.css";

export const metadata = { title: "Jojo Usafi · Shop paging", robots: { index: false, follow: false } };

// Isolate the sample from storefront analytics, cart and the catalogue provider.
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body className="jojo-storefront">{children}</body></html>;
}
