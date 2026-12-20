/**
 * Admin motion tokens for JavaScript animation (motion/react, requestAnimationFrame).
 * Mirror of `src/app/(admin)/admin/admin-motion.css` — keep the two in step; the test checks it.
 * Owner: Lead. Plan: docs/plans/ADMIN-MOTION-PLAN.md.
 */

/** Cubic-bezier control points, usable as a motion/react `ease` array. */
export const ADMIN_EASE = {
  out: [0.23, 1, 0.32, 1],
  in: [0.4, 0, 1, 1],
  inOut: [0.65, 0, 0.35, 1],
} as const;

/** Durations in milliseconds. */
export const ADMIN_DURATION_MS = {
  quick: 120,
  base: 200,
  slow: 300,
  exit: 160,
  count: 400,
  done: 600,
} as const;

/** Distance (px) things travel when they enter. */
export const ADMIN_SHIFT_PX = 8;

/** Gap (ms) between list rows entering; only the first `ADMIN_STAGGER_LIMIT` rows stagger. */
export const ADMIN_STAGGER_MS = 24;
export const ADMIN_STAGGER_LIMIT = 12;

/** Seconds, for motion/react's `duration`. */
export const seconds = (ms: number) => ms / 1000;

/** Stagger delay (ms) for the row at `index`; rows past the limit enter together with the last staggered one. */
export function staggerDelay(index: number, reduced = false): number {
  if (reduced || index <= 0) return 0;
  return Math.min(index, ADMIN_STAGGER_LIMIT) * ADMIN_STAGGER_MS;
}
