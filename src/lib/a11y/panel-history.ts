"use client";

import { useLayoutEffect, useRef } from "react";
import { afterPageUnlock } from "./scroll-lock";

type Panel = "menu" | "cart" | "search" | "filter" | "photo" | "language";
type Entry = { panel: Panel; url: string; y: number; originalUrl?: string };
type Toggle = (open: boolean) => void;

// A single same-URL entry belongs to the storefront, not to a particular
// drawer component. Menu -> Search/Cart replaces the owner of that entry.
const panels = new Map<Panel, Toggle>();
let active: Entry | undefined;
let returning: Entry | undefined;
let pending: (() => void) | undefined;

function current(): Entry | undefined {
  const entry = history.state?.jojoPanel;
  return entry?.url === location.href ? entry : undefined;
}

/** A list can expand to another batch during rotation. Keep the panel on
 * that URL and carry it back to the page underneath when it becomes current. */
export function replacePageUrl(url: URL, state: object) {
  const entry = current();
  if (!entry) return history.replaceState(state, "", url);
  const updated = { ...entry, originalUrl: entry.originalUrl ?? entry.url, url: url.href };
  if (active) active = updated;
  history.replaceState({ ...state, jojoPanel: updated }, "", url);
}

function show(panel: Panel) {
  const entry = current();
  active = { ...entry, panel, url: location.href, y: window.scrollY };
  if (returning) return; // A quick reopen must finish the previous Back first.
  const state = { ...history.state, jojoPanel: active };
  if (!entry) {
    history.pushState(state, "");
    // Forward should leave the shopper wherever they are now.
    history.scrollRestoration = "manual";
  } else if (entry.panel !== panel || entry.y !== active.y) {
    history.replaceState(state, "");
  }
}

function hide(panel: Panel) {
  if (active?.panel !== panel) return;
  active = undefined;
  // React unmounts the old panel before it attaches the next one's effects.
  queueMicrotask(() => {
    const entry = current();
    if (active || returning || !entry) return;
    returning = entry;
    history.back();
  });
}

function onPop(event: PopStateEvent) {
  const previous = returning ?? active;
  if (previous?.originalUrl === location.href && !current()) {
    history.replaceState(history.state, "", previous.url);
  }
  if (returning) {
    const url = returning.url;
    returning = undefined;
    const navigate = pending;
    pending = undefined;
    if (url !== location.href) return;
    event.stopImmediatePropagation();
    if (active) show(active.panel);
    else if (navigate) afterPageUnlock(navigate);
    return;
  }

  const entry = current();
  if (entry && panels.has(entry.panel)) {
    event.stopImmediatePropagation();
    panels.get(entry.panel)?.(true);
  } else if (active?.url === location.href) {
    // A panel-only traversal must not run Next's route restoration, reset
    // search params or cause the scroll lock to close a replacement panel.
    event.stopImmediatePropagation();
    const { panel } = active;
    active = undefined;
    panels.get(panel)?.(false);
  }
}

/** Let Next push the destination from the real page, never from its overlay. */
export function deferPanelNavigation(navigate: () => void) {
  if (!returning && (!active || !current())) return false;
  pending = navigate;
  if (active) panels.get(active.panel)?.(false);
  return true;
}

/** Track the logical open state. The scroll lock separately covers exit motion. */
export function usePanelHistory(panel: Panel, open: boolean, toggle: Toggle) {
  const handler = useRef(toggle);
  useLayoutEffect(() => { handler.current = toggle; });

  useLayoutEffect(() => {
    if (!panels.size) window.addEventListener("popstate", onPop, true);
    panels.set(panel, value => handler.current(value));
    // Refresh keeps the existing entry. Reattach the UI once the header's
    // initial page setup has run, without pushing another Back step.
    let frame = 0;
    if (current()?.panel === panel) {
      // The initial streamed shell can be much shorter than the actual page.
      const start = performance.now();
      let height = 0;
      let changed = start;
      const resume = (now: number) => {
        const entry = current();
        if (active || returning || entry?.panel !== panel) return;
        if (height !== document.documentElement.scrollHeight) {
          height = document.documentElement.scrollHeight;
          changed = now;
        }
        if (now - start < 2500 && (height < entry.y + innerHeight ||
            document.fonts.status === "loading" || now - changed < 150)) {
          frame = requestAnimationFrame(resume);
          return;
        }
        window.scrollTo({ top: entry.y, behavior: "instant" });
        handler.current(true);
      };
      frame = requestAnimationFrame(resume);
    }
    return () => {
      cancelAnimationFrame(frame);
      panels.delete(panel);
      if (!panels.size) window.removeEventListener("popstate", onPop, true);
    };
  }, [panel]);

  useLayoutEffect(() => {
    if (!open) return;
    show(panel);
    return () => hide(panel);
  }, [panel, open]);
}
