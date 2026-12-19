import { expect, it, vi } from "vitest";
import { getAdminCustomer } from "./orders";
import { getServerSupabase } from "@/lib/supabase/server";
vi.mock("./authorize", () => ({ authorize: async () => ({ ok: true, staff: { role: "owner" } }) }));
vi.mock("server-only",()=>({}));
vi.mock("@/lib/supabase/server",()=>({getServerSupabase:vi.fn()}));
it("does not show no orders after the customer's detailed history query fails",async()=>{
  vi.mocked(getServerSupabase).mockResolvedValue({from:(table:string)=>{
    let detailed=false; let offset=0;
    const q={range:(from:number)=>{offset=from;return q;},select:(columns:string)=>{detailed=columns.includes("order_staff_notes");return q;},order:()=>q,eq:()=>q,
      then:(done:(v:unknown)=>unknown)=>Promise.resolve({
        data:offset>0?[]:table==="customers"?[{id:"c",full_name:"Fixture",phone_e164:"+255700000000"}]:detailed?null:[],
        error:detailed?{message:"unavailable"}:null,
      }).then(done)};
    return q;
  }} as never);
  await expect(getAdminCustomer("c")).rejects.toThrow("Could not load customer order history");
});
