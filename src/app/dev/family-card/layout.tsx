import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@/app/globals.css";
import "@/app/shop-tokens.css";
import "@/views/showroom.css";

export const metadata: Metadata = {
  title: "Family card review",
  robots: { index: false, follow: false },
};

export default function ReviewLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body className="jojo-storefront">{children}</body></html>;
}
