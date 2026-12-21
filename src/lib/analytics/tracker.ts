import { isAutomatedBrowser } from "./automation";
import { campaignFor, campaignLabel, type Campaign } from "./campaign";
import { isStaffDevice } from "./staff-device";

export type Device = "mobile" | "tablet" | "desktop";
export type Source = "direct" | "search" | "social" | "referral" | "campaign";
export type Signal =
  | { event: "session_start" | "checkout_start" }
  | { event: "page_view"; sku?: string }
  | { event: "product_view"; sku: string }
  | { event: "cart_add" | "cart_remove"; sku: string; quantity: number }
  | { event: "search"; search_query: string | null; search_results: number }
  | { event: "order_placed"; order_id: string };

type Entry = Signal & { path: string; locale: "en" | "sw" };
/** `campaign` is present only for a visit that landed on a tagged link (S0c). */
type Session = { session_id: string; source: Source; device: Device; campaign?: Campaign };
type Hints = Navigator & { globalPrivacyControl?: boolean; connection?: { saveData?: boolean } };

export function deviceFor(width: number): Device {
  return width < 768 ? "mobile" : width < 1024 ? "tablet" : "desktop";
}

export function sourceFor(url: URL, referrer: string): Source {
  // A tagged link (`src`, or a `utm_source`) wins over whatever the referrer says.
  if (campaignFor(url)) return "campaign";
  try {
    const host = new URL(referrer).hostname;
    if (!host || host === url.hostname) return "direct";
    if (/(^|\.)(google\.(com|co\.tz|co\.uk)|bing\.com|duckduckgo\.com|search\.yahoo\.com)$/.test(host)) return "search";
    if (/(^|\.)(facebook\.com|instagram\.com|tiktok\.com|twitter\.com|x\.com|t\.co|youtube\.com|wa\.me|whatsapp\.com|linkedin\.com)$/.test(host)) return "social";
    return "referral";
  } catch {
    return "direct";
  }
}

export function optedOut(nav: Hints) {
  return nav.doNotTrack === "1" || nav.doNotTrack === "yes" || nav.globalPrivacyControl || nav.connection?.saveData;
}

/** Nothing is stored or sent for privacy signals, automated browsers or staff devices. */
export function excluded(nav: Hints) {
  return !!optedOut(nav) || isAutomatedBrowser(nav) || isStaffDevice();
}

/** Checkout counts only with something to buy: the checkout page's own "not empty" rule. */
export function countsAsCheckout(path: string, items: number) {
  return /^\/(sw\/)?checkout$/.test(path) && items > 0;
}

const storageKey = "jojo.tab.v1";

export function createTracker() {
  let session: Session | undefined;
  let queue: Entry[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  const body = (events: Entry[]) => JSON.stringify({ ...session, events });

  function flush() {
    clearTimeout(timer);
    timer = undefined;
    const events = queue;
    queue = [];
    try {
      if (!events.length || excluded(navigator as Hints)) return;
      // keepalive also works on pagehide and allows omitting cookies and Referer.
      void fetch("/api/events", {
        method: "POST", keepalive: true, credentials: "omit", referrerPolicy: "no-referrer",
        redirect: "error", headers: { "Content-Type": "application/json" }, body: body(events),
      }).catch(() => {});
    } catch { /* Telemetry never interrupts shopping. */ }
  }

  function track(signal: Signal) {
    try {
      if (typeof window === "undefined" || excluded(navigator as Hints)) return;
      const locale = /^\/sw(\/|$)/.test(location.pathname) ? "sw" : "en";
      const route = location.pathname.replace(/^\/sw(?=\/|$)/, "") || "/";
      const path = route.startsWith("/product/") ? "/product" : route;
      if (!/^\/(shop|product|contact|cart|checkout|track-order)?$/.test(path)) return;
      if (!session) {
        const saved = sessionStorage.getItem(storageKey);
        if (saved) {
          const { session_id, source, device, campaign: stored } = JSON.parse(saved);
          if (!/^[a-f0-9-]{36}$/.test(session_id) ||
              !["direct","search","social","referral","campaign"].includes(source) ||
              !["mobile","tablet","desktop"].includes(device)) return;
          // Tabs from before S0c have no campaign. Anything unexpected is "other", never text.
          const campaign = stored == null ? null : campaignLabel(String(stored));
          session = campaign ? { session_id, source: "campaign", device, campaign } : { session_id, source, device };
        } else {
          // First touch only: later pages in this tab keep the landing's source and campaign.
          const landing = new URL(location.href);
          const campaign = campaignFor(landing);
          session = { session_id: crypto.randomUUID(), source: sourceFor(landing, document.referrer),
            device: deviceFor(window.innerWidth), ...(campaign ? { campaign } : {}) };
          sessionStorage.setItem(storageKey, JSON.stringify(session));
          queue.push({ event: "session_start", path, locale });
        }
      }
      const entry: Entry = { ...signal, path, locale };
      if (queue.length && new TextEncoder().encode(body([...queue, entry])).length > 4096) flush();
      queue.push(entry);
      if (queue.length >= 20) flush();
      else timer ??= setTimeout(flush, 1400);
    } catch { /* Blocked storage or unsupported browser: skip collection. */ }
  }
  return { track, flush };
}

export const { track, flush } = createTracker();
