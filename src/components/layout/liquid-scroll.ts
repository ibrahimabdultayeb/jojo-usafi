// Distance between the viewport edge and the centre of the resting drop.
export const inset = 16;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

export function scrollProgress(offset: number, range: number) {
  return range > 0 ? clamp(offset / range) : 0;
}

export function trackOffset(pointerY: number, height: number, range: number) {
  return scrollProgress(pointerY - inset, height - 2 * inset) * Math.max(0, range);
}

// Stretch follows speed in either direction. A damped spring lets the drop
// briefly contract after a flick, without lagging behind the actual scroll.
export function stretchStep(stretch: number, velocity: number, pixels: number, elapsedMs: number) {
  const dt = Math.min(32, Math.max(1, elapsedMs)) / 1000;
  const target = 0.34 * clamp(Math.abs(pixels) / (dt * 2600));
  const acceleration = 440 * (target - stretch) - 24 * velocity;
  velocity += acceleration * dt;
  stretch += velocity * dt;
  if (!target && Math.abs(stretch) < 0.001 && Math.abs(velocity) < 0.02) {
    return { stretch: 0, velocity: 0 };
  }
  return { stretch, velocity };
}
