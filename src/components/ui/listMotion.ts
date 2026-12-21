import { ADMIN_DURATION_MS, staggerDelay } from "@/components/admin/motion/tokens";

export const shouldAnimateLayout = (size: number, reduced: boolean) => size <= 60 && !reduced;

// Stagger the rows entering together, not their positions in the whole catalogue.
export function rowEntrance(index: number, reduced: boolean) {
  if (reduced) return { duration: ADMIN_DURATION_MS.quick, delay: 0, from: { opacity: 0 } };
  // Finish the fade together without transforming the row or any of its controls.
  const delay = staggerDelay(Math.min(index, 5));
  return { duration: 440 - delay, delay, from: { opacity: 0 } };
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

/** Only new rows fade. Re-observing a mounted list must not hide visible rows. */
export function observeRows(root: HTMLElement, fade?: "self" | "parent") {
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const active = new Map<Element, Animation>();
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
  const clearEdges = fade && listEdges(root, fade);
  root.dataset.adminList = "";
  const seen = new WeakSet(Array.from(root.children));
  // Native controls keep their existing tab order. A read-only list gets one entry point.
  function tabStop() {
    if (root.querySelector("a[href],button:enabled,input:enabled,select,summary")) root.removeAttribute("tabindex");
    else if (root.children.length) root.tabIndex = 0;
    else root.removeAttribute("tabindex");
  }
  tabStop();
  const changes = new MutationObserver(records => {
    let order = 0;
    for (const record of records) {
      record.removedNodes.forEach(node => {
        if (node instanceof HTMLElement && node.parentElement !== root) {
          stop(node);
        }
      });
      record.addedNodes.forEach(node => {
        if (!(node instanceof HTMLElement) || node.parentElement !== root || seen.has(node)) return;
        seen.add(node);
        if (root.closest("[data-restoring]") || node.matches(":focus-within,[inert]")) return;
        const { from, duration, delay } = rowEntrance(order++, preference.matches);
        const animation = node.animate([from, { opacity: 1 }], {
          duration, delay, easing: "ease-out", fill: "backwards",
        });
        active.set(node, animation);
        animation.onfinish = () => active.delete(node);
      });
    }
    tabStop();
  });
  changes.observe(root, { childList: true });
  preference.addEventListener("change", stopAll);
  root.addEventListener("focusin", focus);
  root.addEventListener("keydown", move);
  return () => {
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
