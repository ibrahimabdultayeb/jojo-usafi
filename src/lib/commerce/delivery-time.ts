// The empty slot leaves the existing delivery instructions untouched.
export const deliverySlots = ["", ...Array.from({ length: 21 }, (_, i) =>
  String(8 + Math.floor(i / 2)).padStart(2, "0") + (i % 2 ? ":30" : ":00")
)];

const prefix = "Preferred delivery time: ";

export const notesWithTimeLimit = 400 - (prefix.length + "08:00".length + 1);

export function withDeliveryTime(notes: string, time: string) {
  return time ? [notes, prefix + time].filter(Boolean).join("\n") : notes;
}

export function splitDeliveryTime(instructions: string) {
  const last = instructions.slice(instructions.lastIndexOf("\n") + 1);
  const time = last.startsWith(prefix) ? last.slice(prefix.length) : "";
  return time && deliverySlots.includes(time)
    ? { notes: instructions.slice(0, Math.max(0, instructions.length - last.length - 1)), time }
    : { notes: instructions, time: "" };
}
