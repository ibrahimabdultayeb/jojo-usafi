"use client";
import { useSearchParams } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { useAdminLocaleValue as useLocale } from "@/components/admin/AdminLocale";
import { deviceSize, pageSize, readSize, matches, parseList, updateList, type Facet, type Option } from "./model";

/** The dictionary in the admin's language (AdminLocaleProvider: `?lang=` or the remembered choice). */
export function useToolbarCopy() {
  return useLocale().t;
}

export function useListPosition(ready = true) {
  // List components mount with their server-loaded rows. Save before Next
  // changes route, not on unmount when the document may have already shrunk.
  useLayoutEffect(() => {
    if (!ready) return;
    const key = () => "admin.list:" + location.pathname + location.search;
    const initial = key();
    let frame = 0;
    // The results may still be growing when they mount (a bottom pager joining a short
    // page animates the frame height), which clamps an early restore. Re-apply for a
    // few frames until it holds; any scroll intent from the person stops it at once.
    const intent = ["wheel", "touchstart", "keydown", "pointerdown"];
    const halt = () => { cancelAnimationFrame(frame); intent.forEach(type => window.removeEventListener(type, halt)); };
    try {
      const top = Number(sessionStorage.getItem(initial));
      if (top > 0) {
        let tries = 0;
        const restore = () => {
          if (key() !== initial) return halt();
          window.scrollTo({ top, behavior: "instant" });
          if (Math.abs(window.scrollY - top) < 1 || ++tries > 45) return halt();
          frame = requestAnimationFrame(restore);
        };
        intent.forEach(type => window.addEventListener(type, halt, { passive: true }));
        frame = requestAnimationFrame(restore);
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
      halt();
      document.removeEventListener("click", leaving, true);
      window.removeEventListener("pagehide", save);
    };
  }, [ready]);
}

export function useAdminList(facets: Facet[], sorts: Option[], scopes: {label: string; keys: string[]}[] = [], paging?: { id: string; board: boolean }) {
  const query = useSearchParams().toString();
  const params = new URLSearchParams(query);
  const state = parseList(params, facets, sorts);
  const [ready, setReady] = useState(!paging);
  const id = paging?.id;
  const board = paging?.board;
  useListPosition(!id);
  useLayoutEffect(() => {
    if (!id) return;
    const url = new URL(location.href);
    const p = url.searchParams;
    let size = readSize(p.get("per"));
    if (!size) {
      try { size = deviceSize(id, localStorage); } catch { size = pageSize; }
    }
    const view = board && p.get("view") === "board" ? "board" : "list";
    p.set("per", String(size));
    p.set("view", view);
    p.set("page", String(view === "board" ? 1 : state.page));
    if (url.href !== location.href) history.replaceState(null, "", url);
    setReady(true);
  }, [id, board, query, state.page]);

  function change(values: Record<string, string | string[]>) {
    const url = new URL(window.location.href);
    url.search = updateList(url.searchParams, values).toString();
    if (paging) {
      if (typeof values.per === "string" && readSize(values.per)) {
        try { localStorage.setItem("admin.per:" + paging.id, values.per); } catch { /* URL still works. */ }
      }
      if (!url.searchParams.has("page")) url.searchParams.set("page", "1");
      if (url.href !== location.href) history.pushState(null, "", url);
    } else if (url.href !== location.href) window.history.replaceState(null, "", url.href);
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
    ...state, paging, ready: ready && (!paging || (!!readSize(params.get('per')) && params.has('view') && params.has('page'))), facets, sorts, scopes, change, clear, toggle, resetKey: query,
    matches: (text: string, tags: Parameters<typeof matches>[2]) => matches(state, text, tags),
  };
}
export type AdminList = ReturnType<typeof useAdminList>;
