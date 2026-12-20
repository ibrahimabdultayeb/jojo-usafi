import { cubicBezier } from "motion/react";
import { ADMIN_DURATION_MS, ADMIN_EASE } from "./tokens";

const ease = cubicBezier(...ADMIN_EASE.out);

export function interpolateCount(from: number, to: number, elapsed: number) {
  if (elapsed <= 0) return from;
  if (elapsed >= ADMIN_DURATION_MS.count) return to;
  return from + (to - from) * ease(elapsed / ADMIN_DURATION_MS.count);
}

export const feedbackCopy = {
  en: { done: "Done", failed: "Failed", dismiss: "Dismiss", retry: "Try Again", saved: "Settings Saved" },
  sw: { done: "Imekamilika", failed: "Imeshindikana", dismiss: "Funga", retry: "Jaribu Tena", saved: "Mipangilio Imehifadhiwa" },
};
