export const halfThumb = 28;
export const inset = halfThumb + 6;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

export function scrollProgress(offset: number, range: number) {
  return range > 0 ? clamp(offset / range) : 0;
}

export function trackOffset(pointerY: number, height: number, range: number) {
  return scrollProgress(pointerY - inset, height - 2 * inset) * Math.max(0, range);
}

export function pageDelta(distance: number, height: number) {
  return Math.abs(distance) <= halfThumb ? 0 : Math.sign(distance) * height * 0.9;
}
