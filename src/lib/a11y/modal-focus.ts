/** Focus without moving the page or leaving a permanent tab stop. */
export function focusContent(preferred?: HTMLElement | null) {
  const target = preferred?.isConnected && !preferred.closest("[inert]") && !preferred.matches(":disabled")
    ? preferred
    : document.querySelector<HTMLElement>("main, [role=main], h1");
  if (!target) return;
  const previous = target.getAttribute("tabindex");
  if (target.tabIndex < 0) target.setAttribute("tabindex", "-1");
  target.focus({ preventScroll: true });
  if (previous === null) target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
  else target.setAttribute("tabindex", previous);
}

/** Inert each sibling branch up to body; never inert the dialog's ancestors. */
export function containModal(dialog: HTMLElement, initial: HTMLElement | null) {
  const active = document.activeElement;
  const invoker = active instanceof HTMLElement && active !== document.body && !dialog.contains(active) ? active : null;
  const previous = new Map<HTMLElement, boolean>();
  const isolate = () => {
    let branch: HTMLElement = dialog;
    while (branch.parentElement) {
      for (const sibling of branch.parentElement.children) {
        if (sibling instanceof HTMLElement && sibling !== branch) {
          if (!previous.has(sibling)) previous.set(sibling, sibling.inert);
          sibling.inert = true;
        }
      }
      if (branch.parentElement === document.body) break;
      branch = branch.parentElement;
    }
  };
  const focusable = () => Array.from(dialog.querySelectorAll<HTMLElement>(
    'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]'
  )).filter(el => el.tabIndex >= 0 && !el.closest("[inert]") && el.getClientRects().length > 0);
  const focusInside = () => (focusable()[0] ?? dialog).focus({ preventScroll: true });
  const onKey = (event: KeyboardEvent) => {
    if (event.key !== "Tab") return;
    const items = focusable();
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (!items.length || index < 0 || (!event.shiftKey && index === items.length - 1) || (event.shiftKey && index === 0)) {
      event.preventDefault();
      (event.shiftKey ? items.at(-1) ?? dialog : items[0] ?? dialog).focus({ preventScroll: true });
    }
  };
  const onFocus = () => { if (!dialog.contains(document.activeElement)) focusInside(); };
  isolate();
  const observer = new MutationObserver(() => {
    isolate();
    // Disabled choices during full navigation still need a focus destination.
    if (!dialog.contains(document.activeElement) || document.activeElement?.matches(":disabled")) focusInside();
  });
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled"] });
  document.addEventListener("keydown", onKey);
  // A backdrop or scrollbar drag may blur a control to body without a
  // corresponding focusin. Keep Escape routed to the modal after the drag.
  let listening = true;
  const onBlur = (event: FocusEvent) => {
    // During Tab navigation the body can briefly be active before the next
    // control gets focus. Do not interrupt a move within the modal.
    if (event.relatedTarget instanceof Node && dialog.contains(event.relatedTarget)) return;
    queueMicrotask(() => {
      if (listening && document.activeElement === document.body && dialog.isConnected) {
        dialog.focus({ preventScroll: true });
      }
    });
  };
  dialog.addEventListener("focusout", onBlur);
  document.addEventListener("focusin", onFocus);
  (initial ?? dialog).focus({ preventScroll: true });
  return () => {
    listening = false;
    dialog.removeEventListener("focusout", onBlur);
    observer.disconnect();
    document.removeEventListener("keydown", onKey);
    document.removeEventListener("focusin", onFocus);
    previous.forEach((inert, element) => { element.inert = inert; });
    focusContent(invoker);
  };
}
