"use client";

import type { ReactNode } from "react";
import { LocaleProvider } from "./client";
import { words } from "./dictionaries/storefront-en";

export function StoreLocale({ children }: { children: ReactNode }) {
  return <LocaleProvider locale="en" words={words}>{children}</LocaleProvider>;
}
