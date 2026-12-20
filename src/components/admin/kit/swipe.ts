import type { Toast } from "../motion/feedback";

export type TouchPoint = { pointerId: number; clientX: number; clientY: number; timeStamp: number };

// Down towards the screen edge, or sideways. Ignore upward scrolling, tiny
// taps and jitter. Distance and flick thresholds need no layout measurement.
export function swipeOffset(start: TouchPoint, end: TouchPoint) {
  const dx = end.clientX - start.clientX;
  const dy = end.clientY - start.clientY;
  const sideways = Math.abs(dx) > Math.abs(dy);
  const distance = sideways ? Math.abs(dx) : Math.max(0, dy);
  const elapsed = Math.max(1, end.timeStamp - start.timeStamp);
  return {
    x: sideways ? dx : 0,
    y: sideways ? 0 : distance,
    dismiss: start.pointerId === end.pointerId && (distance >= 48 || (distance >= 20 && distance / elapsed >= 0.5)),
  };
}

export function toastControls(
  item: Toast,
  copy: { undo: string; retry: string },
  dismiss: (id: number) => void,
  finish: (action: () => void) => void,
) {
  function close(action?: () => void) {
    finish(() => {
      dismiss(item.id);
      action?.();
    });
  }

  const actions = [
    ...(item.undo ? [{ label: copy.undo, onClick: item.undo }] : []),
    ...(item.retry ? [{ label: copy.retry, onClick: item.retry }] : []),
    ...(item.action ? [item.action] : []),
  ].map(({ label, onClick }) => ({ label, run: () => close(onClick) }));

  return { actions, dismissOnly: () => close() };
}
