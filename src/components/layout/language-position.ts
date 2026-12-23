import { stripLocale } from "@/lib/i18n/config";

const key = "jojo-usafi.language-position.v1";
const cards = "main [data-shop-grid] > [data-family], main .product-tile, main .showroom-shelf-card";
const sections = "main section, main .pdp-actions, footer";

type Place = {
  source: string;
  destination: string;
  time: number;
  menu: boolean;
  y: number;
  product?: string;
  left?: number;
  section: number;
  top?: number;
};

function productPath(card: Element) {
  if (card instanceof HTMLElement && card.dataset.family) return "family:" + card.dataset.family;
  const link = card.querySelector<HTMLAnchorElement>("a[href*='/product/']");
  return link && stripLocale(link.pathname);
}

// A product can be partway through its entrance animation. Use the layout
// position on both pages so the final alignment does not include that transform.
function pageTop(element: HTMLElement) {
  let top = 0;
  for (let node: HTMLElement | null = element; node; node = node.offsetParent as HTMLElement | null) {
    top += node.offsetTop;
  }
  return top;
}

function visible(element: Element, top: number, bottom: number) {
  const box = element.getBoundingClientRect();
  return box.width && box.height && box.right > 0 && box.left < innerWidth &&
    box.top < bottom && box.bottom > top;
}

/** Only an explicit switch writes this. Never infer a return from the URL alone. */
export function rememberLanguagePosition(destination: string, menu: boolean) {
  const top = document.querySelector(".showroom-header")?.getBoundingClientRect().bottom ?? 0;
  const card = Array.from(document.querySelectorAll<HTMLElement>(cards))
    .find(node => visible(node, top, innerHeight));
  const regions = Array.from(document.querySelectorAll<HTMLElement>(sections));
  const section = regions.findIndex(node => visible(node, top, innerHeight));
  const anchor = card ?? regions[section];
  const place: Place = {
    source: location.href.split("#")[0], destination, menu, time: Date.now(), y: scrollY,
    product: card ? productPath(card) ?? undefined : undefined,
    left: card?.closest(".showroom-shelf-rail")?.scrollLeft,
    section, top: anchor ? pageTop(anchor) - scrollY : undefined,
  };
  try { sessionStorage.setItem(key, JSON.stringify(place)); } catch { /* Storage is optional. */ }
}

function takePlace(): Place | undefined {
  try {
    const stored = sessionStorage.getItem(key);
    if (!stored) return;
    sessionStorage.removeItem(key);
    const place: Place = JSON.parse(stored);
    const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
    if (place.destination === location.pathname + location.search + location.hash &&
        place.source === document.referrer && navigation?.type === "navigate" &&
        Date.now() - place.time < 60_000 && Number.isFinite(place.y)) return place;
  } catch { /* Ignore inaccessible or invalid storage. */ }
}

function align(place: Place) {
  // Checkout fragments identify the current step or receipt. Other pages
  // use fragments as links to a specific part of the translated page.
  if (location.hash && stripLocale(location.pathname) !== "/checkout") return;
  const anchor = place.product
    ? Array.from(document.querySelectorAll<HTMLElement>(cards)).find(node => productPath(node) === place.product)
    : document.querySelectorAll<HTMLElement>(sections)[place.section];
  const rail = anchor?.closest(".showroom-shelf-rail");
  if (rail && place.left !== undefined) rail.scrollTo({ left: place.left, behavior: "instant" });
  const top = place.y && anchor && place.top !== undefined
    ? pageTop(anchor) - place.top : place.y;
  window.scrollTo({ top, behavior: "instant" });
}

/** Follow layout changes from streamed content, fonts and the sticky Shop bar.
 * Stop as soon as the shopper interacts. Reopen the menu only after positioning
 * so its scroll lock captures the translated location. */
export function restoreLanguagePosition(reopenMenu: () => void) {
  const place = takePlace();
  if (!place) return;
  const controller = new AbortController();
  const { signal } = controller;
  let timer: number;
  let ready = false;
  const observer = new ResizeObserver(update);
  const deadline = window.setTimeout(finish, 3000);
  function cancel() {
    controller.abort();
    observer.disconnect();
    clearTimeout(timer);
    clearTimeout(deadline);
  }
  function update() {
    // A scroll can itself resize pinned Home sections. Only debounce here,
    // never scroll in response to each individual resize.
    if (signal.aborted) return;
    clearTimeout(timer);
    if (ready) timer = window.setTimeout(finish, 350);
  }
  function finish() {
    if (signal.aborted || !place) return;
    cancel();
    align(place);
    if (place.menu) reopenMenu();
  }
  for (const event of ["pointerdown", "wheel", "touchstart", "keydown", "pagehide", "popstate", "hashchange"]) {
    window.addEventListener(event, cancel, { capture: true, passive: true, signal });
  }
  observer.observe(document.querySelector("main") ?? document.body);
  const loaded = () => document.fonts.ready.then(() => { ready = true; update(); });
  if (document.readyState === "complete") void loaded();
  else window.addEventListener("load", loaded, { once: true, signal });
  align(place);
  return cancel;
}
