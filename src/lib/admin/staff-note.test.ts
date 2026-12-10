import { beforeEach, expect, it, vi } from "vitest";
import { saveStaffNoteAction } from "./staff-note-actions";
import { authorize } from "./authorize";
import { getServerSupabase } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
vi.mock("./authorize", () => ({ authorize: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
const q = { update: vi.fn(), eq: vi.fn(), is: vi.fn(), select: vi.fn() };
beforeEach(() => {
  vi.resetAllMocks();
  for (const method of [q.update, q.eq, q.is]) method.mockReturnValue(q);
  q.select.mockResolvedValue({ data: [{ id: "o" }], error: null });
  vi.mocked(authorize).mockResolvedValue({ ok: true } as never);
  vi.mocked(getServerSupabase).mockResolvedValue({ from: () => q } as never);
});
it("writes only the granted note column, comparing the displayed previous value", async () => {
  expect((await saveStaffNoteAction("o", "  Deliver later  ", "Old")).ok).toBe(true);
  expect(q.update).toHaveBeenCalledWith({ staff_note: "Deliver later" });
  expect(q.eq).toHaveBeenCalledWith("staff_note", "Old");
  expect(revalidatePath).toHaveBeenCalledWith("/admin/orders/o");
  expect(revalidatePath).toHaveBeenCalledWith("/admin/orders");
});
it("supports adding and clearing a note", async () => {
  await saveStaffNoteAction("o", "", null);
  expect(q.update).toHaveBeenCalledWith({ staff_note: null });
  expect(q.is).toHaveBeenCalledWith("staff_note", null);
});
it.each([{ data: [], error: null }, { data: null, error: { code: "42501" } }])("refuses zero-row or denied writes", async result => {
  q.select.mockResolvedValue(result);
  expect((await saveStaffNoteAction("o", "New", null)).ok).toBe(false);
  expect(revalidatePath).not.toHaveBeenCalled();
});
it("checks authorization and length before constructing a client", async () => {
  expect((await saveStaffNoteAction("o", "x".repeat(2001), null)).ok).toBe(false);
  vi.mocked(authorize).mockResolvedValue({ ok: false, message: "Denied" } as never);
  expect((await saveStaffNoteAction("o", "Note", null)).message).toBe("Denied");
  expect(getServerSupabase).not.toHaveBeenCalled();
});
