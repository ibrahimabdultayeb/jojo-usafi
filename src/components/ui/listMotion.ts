import { ADMIN_DURATION_MS, staggerDelay } from "@/components/admin/motion/tokens";

export const shouldAnimateLayout = (size: number, reduced: boolean) => size <= 60 && !reduced;

// Stagger the rows entering together, not their positions in the whole catalogue.
export function rowEntrance(index: number, reduced: boolean) {
  return reduced
    ? { duration: ADMIN_DURATION_MS.quick, delay: 0, from: { opacity: 0 } }
    : { duration: 380, delay: staggerDelay(Math.min(index, 5)), from: { opacity: 0, scale: "0.7" } };
}

export function nextRow(key: string, index: number, count: number) {
  if (!count) return -1;
  switch (key) {
    case "Home": return 0;
    case "End": return count - 1;
    case "ArrowDown": return Math.min(index + 1, count - 1);
    case "ArrowUp": return index < 0 ? count - 1 : Math.max(index - 1, 0);
    default: return -1;
  }
}

// Prefer a real destination or disclosure. Never guess that a row's first button
// is safe to activate (it could cancel an order or revoke someone's access).
function destination(row: HTMLElement) {
  return row.querySelector<HTMLElement>("[data-list-open]:not(:disabled),summary,a[href],button[aria-expanded]:enabled");
}

function rowOf(root: HTMLElement, target: EventTarget | null) {
  if (!(target instanceof HTMLElement) || target.closest("[data-admin-list]") !== root) return null;
  let row = target;
  while (row.parentElement && row.parentElement !== root) row = row.parentElement;
  return row.parentElement === root ? row : null;
}

function move(event: KeyboardEvent) {
  const root = event.currentTarget as HTMLElement;
  const el = event.target;
  if (!(el instanceof HTMLElement) || el.isContentEditable || event.defaultPrevented ||
      event.altKey || event.metaKey || event.ctrlKey || event.shiftKey ||
      el.closest("input,textarea,select,[role=radio],[role=slider],[role=combobox],[role=menu],[role=tablist],[role=spinbutton]")) return;
  const current = rowOf(root, el);
  if (!current && el !== root) return;
  // Links, summary and buttons keep native Enter, Tab, Space and modified clicks.
  if (event.key === "Enter" && current === el) {
    destination(current)?.click();
    return;
  }
  if (!["Home", "End", "ArrowDown", "ArrowUp"].includes(event.key)) return;
  const rows = Array.from(root.children).filter((r): r is HTMLElement =>
    r instanceof HTMLElement && !r.inert && !r.hidden && !r.matches("[aria-hidden=true]"));
  const row = rows[nextRow(event.key, current ? rows.indexOf(current) : -1, rows.length)];
  if (!row) return;
  event.preventDefault();
  const target = destination(row) ?? row;
  if (target === row && !row.hasAttribute("tabindex")) row.tabIndex = -1;
  target.focus();
}

// The viewport can be the list itself or its scroll box. Document lists have
// neither a mask nor a scroll listener. Read once per frame and write on edges only.
export function listEdges(content: HTMLElement, fade?: "self" | "parent") {
  const viewport = fade === "parent"
    ? content.closest<HTMLElement>("[data-list-viewport]") ?? content.parentElement : content;
  if (!viewport) return;
  const original = viewport.style.maskImage;
  let frame = 0;
  let previous = "";
  function update() {
    frame = 0;
    if (!viewport) return;
    const { scrollTop, scrollHeight, clientHeight } = viewport;
    const top = scrollTop > 1 ? 12 : 0;
    const bottom = scrollHeight - clientHeight - scrollTop > 1 ? 12 : 0;
    const mask = top || bottom
      ? `linear-gradient(transparent, currentColor ${top}px, currentColor calc(100% - ${bottom}px), transparent)`
      : original;
    if (previous !== mask) viewport.style.maskImage = previous = mask;
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  const observer = new ResizeObserver(schedule);
  observer.observe(viewport);
  observer.observe(content);
  viewport.addEventListener("scroll", schedule, { passive: true });
  schedule();
  return () => {
    observer.disconnect();
    viewport.removeEventListener("scroll", schedule);
    cancelAnimationFrame(frame);
    viewport.style.maskImage = original;
  };
}

/** One observer per list. Independent CSS scale leaves Motion's layout transform alone. */
export function observeRows(root: HTMLElement, spring: string, fade?: "self" | "parent") {
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const active = new Map<Element, Animation>();
  const ease = CSS.supports("transition-timing-function", "linear(0, 1)") ? spring : "cubic-bezier(.22,1,.36,1)";
  function stop(row: Element) {
    const animation = active.get(row);
    if (animation) {
      animation.onfinish = null;
      animation.cancel();
    }
    active.delete(row);
  }
  function stopAll() { active.forEach((_, row) => stop(row)); }
  function focus(event: FocusEvent) {
    const row = rowOf(root, event.target);
    if (row) stop(row);
  }
  const observer = new IntersectionObserver(entries => {
    let order = 0;
    for (const { target, isIntersecting } of entries) {
      // Scaling moves the bounds of a partly visible row across the boundary.
      // Let that entrance finish instead of cancelling and restarting every frame.
      if (active.has(target) || !isIntersecting || target.parentElement !== root || target.matches(":focus-within,[inert]") || root.closest("[data-restoring]")) continue;
      const reduced = preference.matches;
      const { from, duration, delay } = rowEntrance(order++, reduced);
      const end = reduced ? { opacity: 1 } : { opacity: 1, scale: "1" };
      const animation = target.animate([from, end], {
        duration, delay, easing: reduced ? "ease-out" : ease, fill: "backwards",
      });
      active.set(target, animation);
      animation.onfinish = () => active.delete(target);
    }
  });

  const overflow = fade ? "" : getComputedStyle(root).overflowY;
  const mask = fade ?? (overflow === "auto" || overflow === "scroll" ? "self" : undefined);
  const clearEdges = mask && listEdges(root, mask);
  root.dataset.adminList = "";
  function connect(node: Node) {
    if (node instanceof HTMLElement && node.parentElement === root) observer.observe(node);
  }
  Array.from(root.children).forEach(connect);
  // Native controls keep their existing tab order. A read-only list gets one entry point.
  function tabStop() {
    if (root.querySelector("a[href],button:enabled,input:enabled,select,summary")) root.removeAttribute("tabindex");
    else if (root.children.length) root.tabIndex = 0;
    else root.removeAttribute("tabindex");
  }
  tabStop();
  const changes = new MutationObserver(records => {
    for (const record of records) {
      record.removedNodes.forEach(node => {
        if (node instanceof HTMLElement && node.parentElement !== root) {
          observer.unobserve(node);
          stop(node);
        }
      });
      record.addedNodes.forEach(connect);
    }
    tabStop();
  });
  changes.observe(root, { childList: true });
  preference.addEventListener("change", stopAll);
  root.addEventListener("focusin", focus);
  root.addEventListener("keydown", move);
  return () => {
    observer.disconnect();
    changes.disconnect();
    preference.removeEventListener("change", stopAll);
    root.removeEventListener("focusin", focus);
    root.removeEventListener("keydown", move);
    root.removeAttribute("tabindex");
    delete root.dataset.adminList;
    clearEdges?.();
    stopAll();
  };
}
