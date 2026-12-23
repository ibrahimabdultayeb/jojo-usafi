export const easing = "cubic-bezier(.22,.75,.24,1)";

export function reducedMotion() {
  return matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.hasAttribute("data-showroom-reduced");
}

export function fade(element: HTMLElement) {
  return element.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 160, easing: "ease-out" });
}
