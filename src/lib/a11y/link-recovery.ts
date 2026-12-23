// Runs in the existing early storefront script, before the first link is parsed.
// Listen at the end of bubbling. Next (including deferred panel navigation) and
// intentional cancellations already own any click whose default was prevented.
// A slow document request can leave the old URL visible. Cancel on departure,
// and replace only a temporary drawer entry so Back reaches the page beneath it.
export const linkRecoveryScript = `(() => {
  if (window.jojoLinkRecovery) return;
  let pending;
  window.addEventListener("click", e => {
    try {
      pending?.abort();
      pending = null;
      if (!e.isTrusted || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      const a = e.target?.closest?.("a[href]:not([target]):not([download])");
      if (!a || typeof a.href !== "string") return;
      const from = location.href, to = new URL(a.href);
      if (to.origin !== location.origin || !/^https?:$/.test(to.protocol) ||
          to.href.split("#")[0] === from.split("#")[0]) return;
      const watch = pending = new AbortController();
      const options = { signal: watch.signal };
      const stop = () => watch.abort();
      for (const type of ["beforeunload", "pagehide", "popstate"]) window.addEventListener(type, stop, options);
      window.navigation?.addEventListener("navigate", n => {
        if (n.destination?.url !== from || !n.destination.sameDocument) stop();
      }, options);
      setTimeout(() => {
        try {
          if (watch.signal.aborted) return;
          stop();
          if (e.defaultPrevented || document.hidden || location.href !== from) return;
          if (history.state?.jojoPanel?.url === from) location.replace(to.href);
          else location.assign(to.href);
        } catch {}
      }, 450);
    } catch {}
  });
  window.jojoLinkRecovery = true;
})();`;
