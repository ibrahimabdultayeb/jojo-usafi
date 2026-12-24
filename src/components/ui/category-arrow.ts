// All grids share one owner, including panels rendered over Home. Claim it
// before the dwell starts so even a fly-by stops the previous tile immediately.
let stopActiveTile: (() => void) | undefined;

export function bindTileArrow(arrow: HTMLSpanElement | null) {
  const tile = arrow?.closest<HTMLElement>("[data-category-tile]");
  if (!arrow || !tile) return;
  const controller = new AbortController();
  const options = { signal: controller.signal };
  let timer: number | undefined;
  let touch = false;
  let keyboard = false;

  function clearIntent() {
    window.clearTimeout(timer);
    timer = undefined;
  }
  const stop = () => {
    clearIntent();
    keyboard = false;
    tile.removeAttribute("data-category-active");
    arrow.removeAttribute("data-playing");
    if (stopActiveTile === stop) stopActiveTile = undefined;
  };
  const claim = () => {
    stopActiveTile?.();
    stopActiveTile = stop;
  };
  const play = () => {
    clearIntent();
    if (!arrow.getClientRects().length ||
        document.documentElement.hasAttribute("data-showroom-reduced") ||
        matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!touch) tile.setAttribute("data-category-active", "");
    arrow.setAttribute("data-playing", "");
  };
  const dwell = () => {
    clearIntent();
    timer = window.setTimeout(play, 80);
  };

  tile.addEventListener("pointerenter", event => {
    if (event.pointerType === "touch" || event.buttons || keyboard) return;
    claim();
    dwell();
  }, options);
  tile.addEventListener("pointermove", event => {
    if (event.pointerType !== "touch" && timer !== undefined) dwell();
  }, options);
  tile.addEventListener("pointerleave", event => {
    if (event.pointerType === "touch" || keyboard || stopActiveTile !== stop) return;
    clearIntent();
    tile.removeAttribute("data-category-active");
    // Into the gutter, let the current pass finish forward in at most 80ms.
    // Entering any tile cancels even this tail before another arrow can start.
    for (const animation of arrow.getAnimations({ subtree: true })) animation.playbackRate = 8;
  }, options);
  tile.addEventListener("focus", () => {
    if (touch || !tile.matches(":focus-visible")) return;
    claim();
    keyboard = true;
    play();
  }, options);
  tile.addEventListener("blur", () => { if (keyboard) stop(); }, options);

  // Synchronous on a completed tap, before Header checks data-playing.
  tile.addEventListener("pointerdown", event => {
    touch = event.pointerType === "touch";
    if (touch) claim();
  }, options);
  tile.addEventListener("pointercancel", () => { touch = false; stop(); }, options);
  tile.addEventListener("click", () => {
    if (touch) {
      claim();
      play();
    }
    touch = false;
  }, options);
  const finish = () => {
    // A cancelled pass can report its end after this tile has regained focus.
    if (arrow.getAnimations({ subtree: true }).some(a => a.playState === "running")) return;
    arrow.removeAttribute("data-playing");
  };
  arrow.addEventListener("animationend", finish, options);
  arrow.addEventListener("animationcancel", finish, options);
  return () => {
    controller.abort();
    stop();
  };
}
