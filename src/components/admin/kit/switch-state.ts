/** Pure rules for the kit SquishSwitch (testable without a DOM). */
export interface SwitchState {
  checked: boolean;
  disabled?: boolean;
  /** A save is in flight: the switch keeps focus but ignores presses. */
  pending?: boolean;
}

/** What a key press does: Space and Enter toggle; Escape cancels a drag; everything else is left alone. */
export function switchKeyAction(key: string, state: SwitchState & { dragging?: boolean; repeat?: boolean }): "toggle" | "cancel" | null {
  if (key === "Escape") return state.dragging ? "cancel" : null;
  if (key !== " " && key !== "Enter" && key !== "Spacebar") return null;
  return state.disabled || state.pending || state.repeat || state.dragging ? null : "toggle";
}

/** The ARIA a switch carries. Disabled uses the real attribute; pending keeps focus (aria-disabled) and says it's busy. */
export function switchAttributes({ checked, disabled = false, pending = false }: SwitchState) {
  return {
    role: "switch" as const,
    "aria-checked": checked,
    disabled: disabled || undefined,
    "aria-disabled": !disabled && pending ? true : undefined,
    "aria-busy": pending || undefined,
  };
}

/** Thumb travel on the 46 × 28 px track with a 22 px thumb and 3 px inset. */
export const SWITCH_TRAVEL = { min: 3, max: 21 } as const;

/** Track-relative movement only depends on the pointer delta, even after scrolling. */
export function switchPosition(start: number, delta: number) {
  return Math.max(SWITCH_TRAVEL.min, Math.min(SWITCH_TRAVEL.max, start + delta));
}

/** A drag is a preview until release. Native click handles plain taps. */
export function switchRelease(position: number, moved: boolean, cancelled: boolean, checked: boolean) {
  const next = position > (SWITCH_TRAVEL.min + SWITCH_TRAVEL.max) / 2;
  return moved && !cancelled && checked !== next ? next : null;
}
