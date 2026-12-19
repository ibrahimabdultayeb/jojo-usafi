import { beforeEach, expect, it, vi } from "vitest";
import { auditChanges, getRecentAuditActivity } from "./audit-activity";
import { authorize } from "./authorize";
import { getServerSupabase } from "@/lib/supabase/server";
vi.mock("server-only",()=>({}));
vi.mock("./authorize",()=>({authorize:vi.fn()}));
vi.mock("@/lib/supabase/server",()=>({getServerSupabase:vi.fn()}));
beforeEach(()=>vi.resetAllMocks());
it("does not query audit events for Order staff or signed-out visitors",async()=>{
  vi.mocked(authorize).mockResolvedValue({ok:false,message:"Denied"} as never);
  expect(await getRecentAuditActivity()).toEqual([]);
  expect(getServerSupabase).not.toHaveBeenCalled();
});
it("shows recorded audit activity and surfaces failures",async()=>{
  vi.mocked(authorize).mockResolvedValue({ok:true} as never);
  const range=vi.fn().mockResolvedValue({data:[{id:"a",action:"product.updated",entity_table:"products",entity_key:"SKU",actor_label:"Fixture",occurred_at:"2026-12-10"}],error:null,count:1});
  const q={select:()=>q,order:()=>q,range};
  vi.mocked(getServerSupabase).mockResolvedValue({from:()=>q} as never);
  expect(await getRecentAuditActivity()).toEqual([{id:"a",changes:[],text:"product updated — SKU",by:"Fixture",at:"2026-12-10",href:"/admin/products/SKU"}]);
  range.mockResolvedValue({data:null,error:{message:"offline"},count:null});
  await expect(getRecentAuditActivity()).rejects.toThrow("Could not load audit activity");
});

it("formats only recorded pairs, including cleared offers and visibility", () => {
  expect(auditChanges(["offer_price_tzs", "storefront_visible"], { offer_price_tzs: 12000, storefront_visible: true },
    { offer_price_tzs: null, storefront_visible: false })).toEqual([
    { label: "Offer price", from: "TSh 12,000", to: "Not set" },
    { label: "Storefront visible", from: "Yes", to: "No" },
  ]);
  expect(auditChanges(null, null, { price_tzs: 2000 })).toEqual([]);
});
