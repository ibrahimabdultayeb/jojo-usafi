import { cubicBezier } from "motion/react";
import { ADMIN_DURATION_MS, ADMIN_EASE } from "./tokens";

const ease = cubicBezier(...ADMIN_EASE.out);

export function interpolateCount(from: number, to: number, elapsed: number) {
  if (elapsed <= 0) return from;
  if (elapsed >= ADMIN_DURATION_MS.count) return to;
  return from + (to - from) * ease(elapsed / ADMIN_DURATION_MS.count);
}

export const feedbackCopy = {
  en: { undo: "Undo", done: "Done", failed: "Failed", dismiss: "Dismiss", retry: "Try Again", saved: "Settings Saved" },
  sw: { undo: "Tendua", done: "Imekamilika", failed: "Imeshindikana", dismiss: "Funga", retry: "Jaribu Tena", saved: "Mipangilio Imehifadhiwa" },
};

export { shouldAnimateLayout } from "../../ui/listMotion";
export const toastLimit = 3;
export type Toast = {
  id: number;
  message: string;
  error?: boolean;
  undo?: () => void;
  retry?: () => void;
  tone?: "success" | "error" | "info";
  action?: { label: string; onClick: () => void };
};

export function toastTone(item: Toast) {
  return item.error ? "error" : item.tone ?? "success";
}

// If every visible slot holds an error, queue further errors until a slot opens.
export function enqueue(queue: Toast[], item: Toast) {
  if (queue.length < toastLimit) return [...queue, item];
  const transient = queue.findIndex(entry => toastTone(entry) !== "error");
  if (transient < 0) return toastTone(item) === "error" ? [...queue, item] : queue;
  return [...queue.filter((_, i) => i !== transient), item];
}

export function shouldDismissSheet(distance: number, elapsed: number, height: number) {
  return distance > height * 0.3 || distance / elapsed > 0.5;
}
