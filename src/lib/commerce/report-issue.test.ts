import { beforeEach, expect, it, vi } from "vitest";
import { reportIssue } from "./report-issue";
import { validSocial } from "../socials";
import { can } from "../admin/permissions";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/public", () => ({ getPublicSupabase: () => ({rpc}) }));
function form() {
  const data = new FormData();
  data.set("orderNumber", " ju-123456 ");
  data.set("phone", "0712 345 678");
  data.set("kind", "missing_item");
  data.set("message", " Local test ");
  return data;
}

beforeEach(() => { rpc.mockReset(); });
it("normalizes tracking credentials without exposing the matching result", async () => {
  rpc.mockResolvedValue({data:true,error:null});
  expect(await reportIssue(form())).toBe("sent");
  expect(rpc).toHaveBeenCalledWith("jojo_report_order_issue", {
    p_order_number:"JU-123456", p_phone:"+255712345678", p_kind:"missing_item", p_message:"Local test",
  });
});
it.each([["phone","123"],["orderNumber"," "],["kind","bogus"],["message"," "],["message","a".repeat(1001)]])(
  "rejects invalid %s before dispatch", async (field, value) => {
    const data = form();
    data.set(field,value);
    expect(await reportIssue(data)).toBe(field === "phone" ? "phone" : "invalid");
    expect(rpc).not.toHaveBeenCalled();
  });
it("does not report success on outages", async () => {
  rpc.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({error:{},data:null});
  expect(await reportIssue(form())).toBe("failed");
  expect(await reportIssue(form())).toBe("failed");
});
it("keeps manager access limited to social profiles", () => {
  expect(can("owner","settings.socials")).toBe(true);
  expect(can("manager","settings.socials")).toBe(true);
  expect(can("manager","settings.manage")).toBe(false);
  expect(can("order_staff","settings.socials")).toBe(false);
});
it("restricts links to HTTPS on the matching social network", () => {
  expect(validSocial("TikTok","https://www.tiktok.com/@example")).toBe(true);
  expect(validSocial("Instagram","https://instagram.com/fixture")).toBe(true);
  for (const url of ["https://instagram.com/a","http://facebook.com/a","https://facebook.com.evil.test","https://facebook.com@evil.test"]) {
    expect(validSocial("Facebook",url)).toBe(false);
  }
});
