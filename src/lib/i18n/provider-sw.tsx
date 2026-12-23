"use client";

import type { ReactNode } from "react";
import { LocaleProvider } from "./client";
import { words } from "./dictionaries/storefront-sw";

export function StoreLocale({ children }: { children: ReactNode }) {
  return <LocaleProvider locale="sw" words={words}>{children}</LocaleProvider>;
}
