import { beforeEach, expect, it, vi } from "vitest";
import { getRecentAuditActivity } from "./audit-activity";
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
  expect(await getRecentAuditActivity()).toEqual([{id:"a",text:"product updated — SKU",by:"Fixture",at:"2026-12-10",href:"/admin/products/SKU"}]);
  range.mockResolvedValue({data:null,error:{message:"offline"},count:null});
  await expect(getRecentAuditActivity()).rejects.toThrow("Could not load audit activity");
});
