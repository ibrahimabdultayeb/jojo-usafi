import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const { rpc, pending } = vi.hoisted(() => ({
  rpc:vi.fn(() => ({ abortSignal:vi.fn() })), pending:[] as Array<() => Promise<void>>,
}));
vi.mock("next/server",()=>({ after:(job:()=>Promise<void>)=>pending.push(job) }));
vi.mock("@/lib/supabase/admin",()=>({ getServiceRoleSupabase:()=>({rpc}) }));
const event = { event:"search",locale:"en",path:"/shop",search_query:"SOAP",search_results:0 };
const sample = {session_id:"ce3a5862-aeaa-4560-94a3-0ceb589b62d5",source:"direct",device:"mobile",events:[event]};
async function post(value:unknown, headers:Record<string,string>={}) {
  const body=typeof value==="string"?value:JSON.stringify(value);
  const res=await POST(new Request("https://shop.test/api/events",{
    method:"POST",headers:{"content-type":"application/json",...headers},body,
  }));
  expect(res.status).toBe(204);
}
beforeEach(()=>{ pending.length=0; rpc.mockClear(); });

describe("event intake",()=>{
  it("defers one bounded call and strips free text before forwarding",async()=>{
    await post({...sample,events:[event,{...event,search_query:"Asha +255 789 123 456"}]});
    expect(rpc).not.toHaveBeenCalled();
    await pending[0]();
    expect(rpc).toHaveBeenCalledWith("jojo_ingest_web_events",{
      p_session_id:sample.session_id,p_device:"mobile",p_source:"direct",
      p_events:[{...event,search_query:"soap"},{...event,search_query:null}],
    });
  });

  it("uses the browser-facing host when Next normalises a loopback URL", async () => {
    const submit = (origin: string) => POST(new Request("http://localhost:3487/api/events", {
      method: "POST", body: JSON.stringify(sample),
      headers: { host: "127.0.0.1:3487", origin, "content-type": "application/json" },
    }));
    await submit("http://127.0.0.1:3487");
    await submit("http://localhost:3487");
    await submit("http://127.0.0.1:3488");
    await submit("https://127.0.0.1:3487");
    expect(pending).toHaveLength(1);
  });

  it("drops DNT, GPC, Save-Data, cross-site and malformed payloads",async()=>{
    for (const [name,value] of [["DNT","1"],["Sec-GPC","1"],["Save-Data","on"],
      ["Origin","https://other.example"],["Sec-Fetch-Site","cross-site"],["Content-Type","text/plain"]]) {
      await post(sample,{[name]:value});
    }
    for (const bad of ["{", {...sample,events:[]},{...sample,events:Array(21).fill(event)},
      {...sample,phone:"extra"},{...sample,session_id:"invalid"},{...sample,source:"https://example.org"},
      ...[{path:"/shop?q=private"},{event:"other"},{order_id:sample.session_id},{search_results:-1},
        {event:"cart_add",quantity:0},{email:"private"}].map(change=>({...sample,events:[{...event,...change}]}))]) {
      await post(bad);
    }
    expect(pending).toHaveLength(0);
  });

  it("drops obvious headless browsers and crawlers but keeps real phones, never forwarding the agent",async()=>{
    const automated = [
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36",
      "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
      "Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Mobile Safari/537.36 Chrome-Lighthouse",
      "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
    ];
    for (const agent of automated) await post(sample,{"user-agent":agent});
    expect(pending).toHaveLength(0);
    const phones = [
      "Mozilla/5.0 (Linux; Android 13; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
      "Mozilla/5.0 (Linux; Android 10; CUBOT_X30) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
    ];
    for (const agent of phones) await post(sample,{"user-agent":agent});
    expect(pending).toHaveLength(2);
    await pending[0]();
    expect(JSON.stringify(rpc.mock.calls)).not.toMatch(/Mozilla|Android|SM-A145F/);
  });

  it("uses the byte limit even without a trustworthy length and accepts 20 events",async()=>{
    await post({...sample,events:[{...event,search_query:"é".repeat(2100)}]},{"content-length":"12"});
    expect(pending).toHaveLength(0);
    await post(JSON.stringify({...sample,events:Array(20).fill(event)}).padEnd(4096));
    expect(pending).toHaveLength(1);
  });
});
