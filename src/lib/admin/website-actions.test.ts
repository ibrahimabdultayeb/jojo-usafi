import { beforeEach, describe, expect, it, vi } from "vitest";
import { revalidatePath, revalidateTag } from "next/cache";
import { discardWebsiteDraftAction, publishWebsiteAction, saveWebsiteDraftAction } from "./website-actions";
import { uploadLogoAction, removeLogoAction } from "./logo-actions";
import { authorize } from "./authorize";
import { getServerSupabase } from "@/lib/supabase/server";
import { getServiceRoleSupabase } from "@/lib/supabase/admin";
import type { WebsiteContent } from "./settings";

vi.mock("server-only", () => ({}));
vi.mock("./authorize", () => ({ authorize: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ getServiceRoleSupabase: vi.fn() }));
vi.mock("@/lib/supabase/public", () => ({ publicStorageUrl: (b: string, p: string) => `https://x.test/${b}/${p}` }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));

const rpc = vi.fn();
const content = { heroCtaHref: "/shop", announcementEn: "Hi", showAnnouncement: true } as WebsiteContent;
const denied = { ok: false, reason: "forbidden", message: "Your account cannot do that." };
const allowed = { ok: true, staff: { adminId: "a", name: "Owner", role: "owner" } };

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(authorize).mockResolvedValue(allowed as never);
  vi.mocked(getServerSupabase).mockResolvedValue({ rpc } as never);
});

describe("saving a draft keeps it away from customers", () => {
  it("writes the draft through the database function and does not refresh the live site", async () => {
    rpc.mockResolvedValue({ data: "2026-12-20T10:00:00.000001+00:00", error: null });
    const result = await saveWebsiteDraftAction(content, null);
    expect(result).toMatchObject({ ok: true, version: "2026-12-20T10:00:00.000001+00:00" });
    expect(rpc).toHaveBeenCalledWith("jojo_save_website_draft", expect.objectContaining({ p_version: null }));
    expect(revalidateTag).not.toHaveBeenCalled();
    expect(vi.mocked(revalidatePath).mock.calls.every(([path]) => path === "/admin/more/website")).toBe(true);
  });

  it("sends the cleaned, whitelisted draft only", async () => {
    rpc.mockResolvedValue({ data: "v2", error: null });
    await saveWebsiteDraftAction({ ...content, announcementEn: "  Hello  ", categoryOrder: ["x"] } as WebsiteContent, "v1");
    const sent = rpc.mock.calls[0][1].p_content;
    expect(sent.announcement_en).toBe("Hello");
    expect(sent).not.toHaveProperty("category_order");
    expect(Object.keys(sent)).toHaveLength(21);
  });

  it.each(["//outside.example", "/a\\b", "/path\tbad", "https://evil.example"])("refuses the unsafe link %s before any query", async (heroCtaHref) => {
    const result = await saveWebsiteDraftAction({ ...content, heroCtaHref }, null);
    expect(result.ok).toBe(false);
    expect(getServerSupabase).not.toHaveBeenCalled();
  });

  it("reports a draft someone else changed instead of overwriting it", async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    const result = await saveWebsiteDraftAction(content, "old");
    expect(result.ok).toBe(false);
    expect(result.message).toContain("Someone else changed this draft");
  });
});

describe("permissions", () => {
  it.each([
    ["save", () => saveWebsiteDraftAction(content, null)],
    ["discard", () => discardWebsiteDraftAction("v")],
    ["publish", () => publishWebsiteAction("v")],
  ] as const)("%s is refused for a person without website access, before the database", async (_name, run) => {
    vi.mocked(authorize).mockResolvedValue(denied as never);
    const result = await run();
    expect(result.ok).toBe(false);
    expect(getServerSupabase).not.toHaveBeenCalled();
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("asks for the website capability", async () => {
    rpc.mockResolvedValue({ data: "v", error: null });
    await saveWebsiteDraftAction(content, null);
    expect(authorize).toHaveBeenCalledWith("website.manage");
  });

  it("surfaces a database refusal as a failure, never as saved", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "insufficient_privilege" } });
    expect((await saveWebsiteDraftAction(content, null)).ok).toBe(false);
    expect((await publishWebsiteAction("v")).ok).toBe(false);
    expect((await discardWebsiteDraftAction("v")).ok).toBe(false);
    expect(revalidateTag).not.toHaveBeenCalled();
  });
});

describe("publish and discard", () => {
  it("publishes the previewed version, refreshes the storefront and names what changed", async () => {
    rpc.mockResolvedValue({ data: ["announcement_en", "show_brands"], error: null });
    const result = await publishWebsiteAction("v1");
    expect(rpc).toHaveBeenCalledWith("jojo_publish_website_draft", { p_version: "v1" });
    expect(result.ok).toBe(true);
    expect(result.changed).toEqual(["Announcement (English)", "Brand logos"]);
    expect(revalidateTag).toHaveBeenCalledWith("catalogue");
  });

  it("refuses to publish when there is no draft or the draft moved on", async () => {
    expect((await publishWebsiteAction(null)).ok).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
    rpc.mockResolvedValue({ data: null, error: null });
    const stale = await publishWebsiteAction("old");
    expect(stale.ok).toBe(false);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("discard throws the draft away without touching the live site", async () => {
    rpc.mockResolvedValue({ data: true, error: null });
    const result = await discardWebsiteDraftAction("v1");
    expect(result).toMatchObject({ ok: true, version: null });
    expect(rpc).toHaveBeenCalledWith("jojo_discard_website_draft", { p_version: "v1" });
    expect(revalidateTag).not.toHaveBeenCalled();
    expect((await discardWebsiteDraftAction(null)).ok).toBe(false);
  });
});

describe("logo actions", () => {
  const form = (bytes: Uint8Array, name = "logo.png") => {
    const data = new FormData();
    data.set("file", new File([bytes as BlobPart], name, { type: "image/png" }));
    return data;
  };

  it("are refused without the logo capability, before any storage client exists", async () => {
    vi.mocked(authorize).mockResolvedValue(denied as never);
    expect((await uploadLogoAction(form(new Uint8Array([1])))).ok).toBe(false);
    expect((await removeLogoAction()).ok).toBe(false);
    expect(getServiceRoleSupabase).not.toHaveBeenCalled();
    expect(getServerSupabase).not.toHaveBeenCalled();
  });

  it("refuse an SVG and an oversize file before storing anything", async () => {
    const svg = new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'></svg>");
    const big = new Uint8Array(1024 * 1024 + 1);
    expect((await uploadLogoAction(form(svg, "logo.svg"))).message).toContain("SVG");
    expect((await uploadLogoAction(form(big))).ok).toBe(false);
    expect(getServiceRoleSupabase).not.toHaveBeenCalled();
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("ask for the logo capability, which Owner and Manager hold", async () => {
    rpc.mockResolvedValue({ data: "2026-12-20T10:00:00+00:00", error: null });
    const result = await removeLogoAction();
    expect(authorize).toHaveBeenCalledWith("settings.logo");
    expect(result).toMatchObject({ ok: true, logoUrl: null });
    expect(revalidateTag).toHaveBeenCalledWith("catalogue");
  });
});
