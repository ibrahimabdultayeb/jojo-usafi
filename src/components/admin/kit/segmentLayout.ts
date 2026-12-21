/** Signed movement of the scroll strip only. Reserve space for the faded edges. */
export function revealOffset(strip: Pick<DOMRectReadOnly, "left" | "right" | "width">, item: Pick<DOMRectReadOnly, "left" | "right" | "width">) {
  const margin = Math.min(18, Math.max(0, (strip.width - item.width) / 2));
  if (item.left < strip.left + margin) return Math.floor(item.left - strip.left - margin);
  if (item.right > strip.right - margin) return Math.ceil(item.right - strip.right + margin);
  return 0;
}

export function visibleEdges({ scrollLeft, clientWidth, scrollWidth }: Pick<HTMLElement, "scrollLeft" | "clientWidth" | "scrollWidth">) {
  return { left: scrollLeft > 1, right: scrollLeft + clientWidth < scrollWidth - 1 };
}
