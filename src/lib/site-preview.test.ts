import { beforeEach, describe, expect, it, vi } from "vitest";
import { draftMode } from "next/headers";
import { getPreviewState } from "./site-preview";
import { applyDraft, type RawContent } from "./site-content";
import { authorize } from "@/lib/admin/authorize";
import { getServerSupabase } from "@/lib/supabase/server";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ draftMode: vi.fn() }));
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn, revalidatePath: vi.fn(), revalidateTag: vi.fn() }));
vi.mock("@/lib/admin/authorize", () => ({ authorize: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ getServerSupabase: vi.fn() }));
vi.mock("@/lib/supabase/public", () => ({ getPublicSupabase: vi.fn() }));

const query = { select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn() };

beforeEach(() => {
  vi.resetAllMocks();
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  vi.mocked(getServerSupabase).mockResolvedValue({ from: () => query } as never);
});

describe("preview state: a draft is only ever read for signed-in website staff", () => {
  it("a customer (no preview cookie) triggers no session or draft lookup", async () => {
    vi.mocked(draftMode).mockResolvedValue({ isEnabled: false } as never);
    expect(await getPreviewState()).toEqual({ active: false });
    expect(authorize).not.toHaveBeenCalled();
    expect(getServerSupabase).not.toHaveBeenCalled();
  });

  it("a copied preview cookie without a staff session reads nothing", async () => {
    vi.mocked(draftMode).mockResolvedValue({ isEnabled: true } as never);
    vi.mocked(authorize).mockResolvedValue({ ok: false, reason: "signed_out", message: "" } as never);
    expect(await getPreviewState()).toEqual({ active: false });
    expect(query.maybeSingle).not.toHaveBeenCalled();
  });

  it("staff with the cookie get the draft", async () => {
    vi.mocked(draftMode).mockResolvedValue({ isEnabled: true } as never);
    vi.mocked(authorize).mockResolvedValue({ ok: true, staff: {} } as never);
    query.maybeSingle.mockResolvedValue({ data: { content: { announcement_en: "Draft" } }, error: null });
    expect(await getPreviewState()).toEqual({ active: true, hasDraft: true, draft: { announcement_en: "Draft" } });
    expect(authorize).toHaveBeenCalledWith("website.manage");
  });

  it("staff with no draft are told so", async () => {
    vi.mocked(draftMode).mockResolvedValue({ isEnabled: true } as never);
    vi.mocked(authorize).mockResolvedValue({ ok: true, staff: {} } as never);
    query.maybeSingle.mockResolvedValue({ data: null, error: null });
    expect(await getPreviewState()).toEqual({ active: true, hasDraft: false, draft: null });
  });
});

describe("applyDraft", () => {
  const live = { announcement_en: "Live", show_announcement: true, hero_cta_href: "/shop", category_order: ["a"] } as unknown as RawContent;

  it("overrides known fields of the right type only", () => {
    const next = applyDraft(live, { announcement_en: "Draft", show_announcement: "no", hero_cta_href: null, category_order: ["z"], evil: 1 });
    expect(next.announcement_en).toBe("Draft");
    expect(next.show_announcement).toBe(true);
    expect(next.hero_cta_href).toBeNull();
    expect(next.category_order).toEqual(["a"]);
    expect(next).not.toHaveProperty("evil");
  });

  it("does not mutate the live row", () => {
    applyDraft(live, { announcement_en: "Draft" });
    expect(live.announcement_en).toBe("Live");
  });
});
