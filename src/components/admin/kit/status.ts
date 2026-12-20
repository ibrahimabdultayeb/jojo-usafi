/** Pure rules for the kit StatusMark glyph and StatusChip (testable without a DOM). */
export type StatusGlyph = "idle" | "ring" | "arc" | "tick" | "error";
export type StatusTone = "neutral" | "info" | "warning" | "danger" | "success";

/** The glyph a chip shows when the caller doesn't choose one. */
export const TONE_GLYPH: Record<StatusTone, StatusGlyph> = {
  neutral: "idle",
  info: "arc",
  warning: "ring",
  danger: "error",
  success: "tick",
};

/**
 * Arc length (0–1). A number draws that much of the ring and holds still;
 * no number means "working, length unknown", which spins (unless reduced motion).
 */
export function arcFor(glyph: StatusGlyph, progress?: number): { arc: number; spin: boolean } {
  if (glyph !== "arc") return { arc: 1, spin: false };
  if (typeof progress === "number" && Number.isFinite(progress)) return { arc: Math.min(1, Math.max(0, progress)), spin: false };
  return { arc: 0.68, spin: true };
}
