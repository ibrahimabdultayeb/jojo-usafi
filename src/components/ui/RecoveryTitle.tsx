"use client";
import { useEffect } from "react";
/** Next 15 can retain root metadata after a notFound boundary replaces a route. */
export function RecoveryTitle({ title }: { title: string }) {
  useEffect(() => { document.title = title; }, [title]);
  return null;
}
