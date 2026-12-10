import { beforeEach, expect, it, vi } from "vitest";
import { saveStaffNoteAction } from "./staff-note-actions";
import { authorize } from "./authorize";
import { getServerSupabase } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
vi.mock("./authorize", () => ({ authorize: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
const q = { insert: vi.fn(), update: vi.fn(), delete: vi.fn(), eq: vi.fn(), select: vi.fn() };
const from = vi.fn();
const previous = "2026-12-10T12:00:00.123456+00:00";
beforeEach(() => {
  vi.resetAllMocks();
  for (const method of [q.insert, q.update, q.delete, q.eq]) method.mockReturnValue(q);
  q.select.mockResolvedValue({ data: [{ order_id: "o" }], error: null });
  from.mockReturnValue(q);
  vi.mocked(authorize).mockResolvedValue({ ok: true, staff: { session: { userId: "user" } } } as never);
  vi.mocked(getServerSupabase).mockResolvedValue({ from } as never);
});
it("updates the private table using the exact displayed timestamp and session user", async () => {
  expect((await saveStaffNoteAction("o", "  Deliver later  ", previous)).ok).toBe(true);
  expect(from).toHaveBeenCalledWith("order_staff_notes");
  expect(q.update).toHaveBeenCalledWith({ note: "Deliver later", updated_by: "user" });
  expect(q.eq).toHaveBeenCalledWith("order_id", "o");
  expect(q.eq).toHaveBeenCalledWith("updated_at", previous);
  expect(revalidatePath).toHaveBeenCalledWith("/admin/orders/o");
});
it("adds using insert so another person's new note cannot be overwritten", async () => {
  await saveStaffNoteAction("o", "New", null);
  expect(q.insert).toHaveBeenCalledWith({ order_id: "o", note: "New", updated_by: "user" });
});
it("clears by deleting only the displayed version", async () => {
  await saveStaffNoteAction("o", "  ", previous);
  expect(q.delete).toHaveBeenCalled();
  expect(q.eq).toHaveBeenCalledWith("updated_at", previous);
  expect(q.update).not.toHaveBeenCalled();
});
it.each([{ data: [], error: null }, { data: null, error: { code: "42501" } }, { data: null, error: { code: "23505" } }])("refuses missing, denied and concurrent writes", async result => {
  q.select.mockResolvedValue(result);
  expect((await saveStaffNoteAction("o", "New", null)).ok).toBe(false);
  expect(revalidatePath).not.toHaveBeenCalled();
});
it("refuses stale clears", async () => {
  q.select.mockResolvedValue({ data: [], error: null });
  expect((await saveStaffNoteAction("o", "", previous)).ok).toBe(false);
});
it("accepts the limit and checks authorization and overlength before accessing data", async () => {
  expect((await saveStaffNoteAction("o", "x".repeat(2000), null)).ok).toBe(true);
  vi.mocked(getServerSupabase).mockClear();
  expect((await saveStaffNoteAction("o", "x".repeat(2001), null)).ok).toBe(false);
  vi.mocked(authorize).mockResolvedValue({ ok: false, message: "Denied" } as never);
  expect((await saveStaffNoteAction("o", "Note", null)).message).toBe("Denied");
  expect(getServerSupabase).not.toHaveBeenCalled();
});
