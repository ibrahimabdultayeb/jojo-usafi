"use client";
import { useSearchParams } from "next/navigation";
import { useLayoutEffect } from "react";
import { getDictionary } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";
import { matches, parseList, updateList, type Facet, type Option } from "./model";

export function useToolbarCopy() {
  const { locale } = useLocale();
  const lang = useSearchParams().get("lang");
  return getDictionary(lang === "sw" || lang === "en" ? lang : locale);
}

function useListPosition() {
  // List components mount with their server-loaded rows. Save before Next
  // changes route, not on unmount when the document may have already shrunk.
  useLayoutEffect(() => {
    const key = () => "admin.list:" + location.pathname + location.search;
    const initial = key();
    let frame = 0;
    try {
      const top = Number(sessionStorage.getItem(initial));
      if (top > 0) {
        const restore = () => {
          if (key() === initial) window.scrollTo({ top, behavior: "instant" });
        };
        frame = requestAnimationFrame(() => {
          restore();
          frame = requestAnimationFrame(restore);
        });
      }
    } catch { /* Storage may be disabled. */ }
    function save() {
      try { sessionStorage.setItem(key(), String(window.scrollY)); } catch { /* best effort */ }
    }
    function leaving(event: MouseEvent) {
      if (event.target instanceof Element && event.target.closest("a[href]")) save();
    }
    document.addEventListener("click", leaving, true);
    window.addEventListener("pagehide", save);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("click", leaving, true);
      window.removeEventListener("pagehide", save);
    };
  }, []);
}

export function useAdminList(facets: Facet[], sorts: Option[], scopes: {label: string; keys: string[]}[] = []) {
  const query = useSearchParams().toString();
  const state = parseList(new URLSearchParams(query), facets, sorts);
  useListPosition();

  function change(values: Record<string, string | string[]>) {
    const url = new URL(window.location.href);
    url.search = updateList(url.searchParams, values).toString();
    if (url.href !== location.href) window.history.replaceState(null, "", url.href);
  }
  function toggle(key: string, value: string) {
    const current = state.selected[key];
    change({ [key]: current.includes(value) ? current.filter(v => v !== value) : [...current, value] });
  }
  function clear() {
    const keys = ["q", "sort", ...facets.map(f => f.key), ...scopes.flatMap(scope => scope.keys)];
    change(Object.fromEntries(keys.map(key => [key, ""])));
  }
  return {
    ...state, facets, sorts, scopes, change, clear, toggle, resetKey: query,
    matches: (text: string, tags: Parameters<typeof matches>[2]) => matches(state, text, tags),
  };
}
export type AdminList = ReturnType<typeof useAdminList>;
