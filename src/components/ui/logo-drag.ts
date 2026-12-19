/** Taking capture from a touched link bubbles its lostpointercapture to the loop. */
export function cancelsLogoDrag(event: Pick<PointerEvent, 'type' | 'target' | 'currentTarget'>) {
  return event.type === 'pointercancel' ||
    (event.type === 'lostpointercapture' && event.target === event.currentTarget);
}
