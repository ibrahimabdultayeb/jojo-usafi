// The capture listener is installed before the server-rendered buttons are parsed.
// Only React's existing cart action writes to the cart, after saved lines are known.
export const earlyAddScript = `(() => {
  if (window.jojoPendingAdds) return;
  const pending = window.jojoPendingAdds = new WeakMap();
  document.addEventListener("click", event => {
    const button = event.target instanceof Element && event.target.closest("button[data-pending-add][aria-busy=true]");
    if (!button || button.disabled) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    pending.set(button, Math.min(99, (pending.get(button) || 0) + 1));
  }, true);
})();`;

export function takePendingAdds(button: HTMLButtonElement | null) {
  const pending = (window as Window & {
    jojoPendingAdds?: WeakMap<HTMLButtonElement, number>;
  }).jojoPendingAdds;
  const amount = button && pending?.get(button);
  if (amount) pending?.delete(button!);
  return amount || 0;
}
