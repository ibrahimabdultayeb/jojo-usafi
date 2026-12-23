import { beforeEach, describe, expect, it, vi } from "vitest";
import { firstIssueField, issueFieldErrors } from "./report-fields";
import { reportIssue } from "./report-issue";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/public", () => ({ getPublicSupabase: () => ({ rpc }) }));

const good = { orderNumber: " ju-123456 ", phone: "0712 345 678", kind: "missing_item", message: " Local test " };

describe("report form: one message per field", () => {
  it("a complete report has no problems", () => {
    expect(issueFieldErrors(good)).toEqual({});
    expect(firstIssueField({})).toBeNull();
  });

  it("an empty form flags every field, and focus goes to the first (order number)", () => {
    const errors = issueFieldErrors({ orderNumber: " ", phone: "", kind: "", message: "  " });
    expect(errors).toEqual({ orderNumber: "required", phone: "required", kind: "required", message: "required" });
    expect(firstIssueField(errors)).toBe("orderNumber");
  });

  it("tells a missing phone apart from a phone that is not Tanzanian", () => {
    expect(issueFieldErrors({ ...good, phone: "" }).phone).toBe("required");
    expect(issueFieldErrors({ ...good, phone: "12345" }).phone).toBe("phone");
    expect(firstIssueField(issueFieldErrors({ ...good, phone: "12345", message: "" }))).toBe("phone");
  });

  it("accepts only the four kinds", () => {
    expect(issueFieldErrors({ ...good, kind: "bogus" }).kind).toBe("required");
  });

  describe("matches the server action exactly", () => {
    beforeEach(() => { rpc.mockReset(); rpc.mockResolvedValue({ data: true, error: null }); });
    const cases: [string, Partial<typeof good>][] = [
      ["complete", {}], ["blank order", { orderNumber: " " }], ["long order", { orderNumber: "J".repeat(65) }],
      ["bad phone", { phone: "123" }], ["blank phone", { phone: "" }], ["bogus kind", { kind: "bogus" }],
      ["blank message", { message: " " }], ["long message", { message: "a".repeat(1001) }],
    ];
    it.each(cases)("%s", async (_, change) => {
      const values = { ...good, ...change };
      const form = new FormData();
      for (const [key, value] of Object.entries(values)) form.set(key, value);
      const server = await reportIssue(form);
      const client = issueFieldErrors(values);
      // The client lets through exactly what the server would accept.
      expect(Object.keys(client).length === 0).toBe(server === "sent");
      if (server === "phone") expect(client.phone).toBeDefined();
    });
  });
});
