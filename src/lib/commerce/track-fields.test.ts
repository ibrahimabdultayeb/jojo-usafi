import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDictionary } from "@/lib/i18n";
import { firstTrackField, trackFieldErrors } from "./track-fields";
import { trackOrderAction } from "./actions";
import { emptyTrackState } from "./state";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/public", () => ({ getPublicSupabase: () => ({ rpc }) }));

describe("Track Order: one message per field", () => {
  it("empty fields: both flagged, focus goes to the order number", () => {
    const errors = trackFieldErrors({ orderNumber: "  ", phone: "" });
    expect(errors).toEqual({ orderNumber: "required", phone: "required" });
    expect(firstTrackField(errors)).toBe("orderNumber");
  });

  it("a phone that is not Tanzanian is told apart from a missing one", () => {
    expect(trackFieldErrors({ orderNumber: "JU-900251", phone: "12345" })).toEqual({ phone: "phone" });
    expect(firstTrackField({ phone: "phone" })).toBe("phone");
  });

  it("complete details pass", () => {
    expect(trackFieldErrors({ orderNumber: "ju-900251", phone: "0712 884 210" })).toEqual({});
    expect(firstTrackField({})).toBeNull();
  });

  describe("agrees with the server action", () => {
    beforeEach(() => { rpc.mockReset(); rpc.mockResolvedValue({ data: null, error: null }); });
    const form = (orderNumber: string, phone: string) => {
      const data = new FormData();
      data.set("locale", "en"); data.set("orderNumber", orderNumber); data.set("phone", phone);
      return data;
    };
    it.each([
      ["", ""], [" ", "0712 884 210"], ["JU-900251", ""], ["JU-900251", "12345"], ["JU-900251", "0712 884 210"],
    ])("order %j, phone %j", async (orderNumber, phone) => {
      const server = await trackOrderAction(emptyTrackState, form(orderNumber, phone));
      const client = trackFieldErrors({ orderNumber, phone });
      const t = getDictionary("en").track;
      // The page lets through exactly what the server would look up (and the lookup itself answers privately).
      const serverRefused = server.error === t.subtitle || server.error === t.invalidPhone;
      expect(Object.keys(client).length > 0).toBe(serverRefused);
      if (server.error === t.invalidPhone) expect(client.phone).toBe("phone");
    });
  });
});
