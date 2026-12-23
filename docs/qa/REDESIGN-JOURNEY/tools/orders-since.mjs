// Every LOCAL order created since a time, with who placed it (accounting for test runs).
//   . ./scripts/dev/Use-LocalSupabase.ps1; node docs/qa/REDESIGN-JOURNEY/tools/orders-since.mjs 2026-12-23T10:00:00Z
const DB = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "", KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
if (!/^http:\/\/(127\.0\.0\.1|localhost):54321\/?$/.test(DB) || !KEY) throw Error("not pointed at the local Supabase (run Use-LocalSupabase.ps1)");
const since = process.argv[2] ?? new Date(Date.now() - 3600e3).toISOString();
const r = await fetch(new URL(`/rest/v1/orders?select=order_number,customer_name,created_at&created_at=gte.${encodeURIComponent(since)}&order=created_at.asc`, DB), { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } });
const rows = await r.json();
const by = {};
for (const o of rows) by[o.customer_name] = (by[o.customer_name] ?? 0) + 1;
console.log(`${rows.length} local orders since ${since}: ${rows[0]?.order_number ?? "-"} … ${rows.at(-1)?.order_number ?? "-"}`);
console.log(JSON.stringify(by));
if (process.argv.includes("--list")) for (const o of rows) console.log(o.order_number, o.customer_name, o.created_at);
