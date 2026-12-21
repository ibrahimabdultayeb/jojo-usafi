"use client";
import { useEffect, useRef, useState } from "react";
import { type AdminList, useListPosition } from "./useAdminList";
import type { PageResult } from "./model";

// The page endpoint enforces permissions and parses the same URL as the toolbar.
// Never mix in-flight responses, or refetch adjacent columns on Show more.
export function usePagedData<T extends PageResult<unknown>>(list: AdminList, endpoint: string) {
  const { ready, per, resetKey: query } = list;
  const [data, setData] = useState<{ result: T; key: string; per: AdminList["per"]; view: AdminList["view"] }>();
  const [error, setError] = useState<number>();
  const [pending, setPending] = useState(true);
  const [revision, setRevision] = useState(0);
  const cache = useRef<{ key: string; result: T } | null>(null);
  useListPosition(!!data);
  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    const { signal } = controller;
    const params = new URLSearchParams(query);
    const base = new URLSearchParams(params);
    for (const key of params.keys()) if (key.startsWith("more.") || key === "column" || key === "lane") base.delete(key);
    const view = base.get("view") === "board" ? "board" : "list";
    const key = endpoint + "?" + base;
    async function read(search: URLSearchParams): Promise<T> {
      const response = await fetch(endpoint + "?" + search, { signal, cache:"no-store", redirect:"error" });
      if (!response.ok) throw response.status;
      return response.json();
    }
    async function load() {
      setError(undefined);
      setPending(true);
      const cached = cache.current;
      const result = cached?.key === key ? cached.result : await read(base);
      const columns = { ...result.columns };
      const url = new URL(location.href);
      url.searchParams.set("page", String(result.page));
      for (const [id, group] of Object.entries(columns)) {
        const field = "more." + id;
        const depth = Number(params.get(field));
        const target = Math.min(Math.ceil(group.total / per), Number.isSafeInteger(depth) && depth > 0 ? depth : 1);
        let rows = group.rows.slice(0, target * per);
        for (let n = Math.ceil(rows.length / per) + 1; n <= target; n++) {
          const request = new URLSearchParams(base);
          request.set("column", id);
          request.set("page", String(n));
          const next = await read(request);
          if (next.page !== n || next.columns[id]?.total !== group.total) throw Error("Board changed");
          rows = rows.concat(next.columns[id].rows);
        }
        columns[id] = { ...group, rows };
        if (target > 1) url.searchParams.set(field, String(target));
        else url.searchParams.delete(field);
      }
      if (signal.aborted || new URLSearchParams(location.search).toString() !== query) return;
      const complete = { ...result, columns };
      base.set("page", String(result.page));
      const settled = endpoint + "?" + base;
      cache.current = { key:settled, result:complete };
      setData({ result:complete, key:settled, per, view });
      setPending(false);
      if (url.href !== location.href) history.replaceState(null, "", url);
    }
    load().catch(reason => {
      if (signal.aborted) return;
      if (reason === 403 || reason === 401) {
        setData(undefined);
        cache.current = null;
      }
      setPending(false);
      setError(typeof reason === "number" ? reason : 500);
    });
    return () => controller.abort();
  }, [endpoint, query, ready, per, revision]);

  function reload() {
    cache.current = null;
    setRevision(n => n + 1);
  }
  function more(id: string) {
    if (!data || pending) return;
    const url = new URL(location.href);
    url.searchParams.set("more." + id, String(Math.ceil(data.result.columns[id].rows.length / per) + 1));
    history.pushState(null, "", url);
  }
  return { data, pending, error, reload, more };
}
