// Mobile audit 3: list the LOCAL catalogue (never the hosted one) so tests can pick
// realistic products: longest names, variants, out of stock, categories, brands.
// Prints names and counts only, never keys.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
assert(/^http:\/\/127\.0\.0\.1:54321\/?$/.test(url ?? ""), "Refusing: database is not the local 127.0.0.1 stack");

async function read(table, query = "select=*") {
  const res = await fetch(`${url}/rest/v1/${table}?${query}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
  assert(res.ok, table + " " + res.status);
  return res.json();
}

const [shelf, brands, categories] = await Promise.all([
  read("product_shelf"), read("brands", "select=*&active=eq.true"), read("categories", "select=*&active=eq.true"),
]);
const out = { shelf, brands, categories };
writeFileSync(process.argv[2] ?? "catalogue.json", JSON.stringify(out, null, 1));
console.log("products", shelf.length, "brands", brands.length, "categories", categories.length);
console.log("columns", Object.keys(shelf[0] ?? {}).join(","));
