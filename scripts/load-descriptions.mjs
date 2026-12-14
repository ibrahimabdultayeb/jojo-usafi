#!/usr/bin/env node
// Operator-only loader. Never auto-load .env files or log database errors/keys.
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { createClient } from "@supabase/supabase-js";

export function parseDescriptions(csv) {
  const rows = [];
  let row = [], cell = "", quoted = false, closed = false;
  csv = csv.replace(/^\uFEFF/, "");
  for (let i = 0; i < csv.length; i++) {
    const c = csv[i];
    if (quoted) {
      if (c === '"' && csv[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') { quoted = false; closed = true; }
      else cell += c;
    } else if (c === '"' && !cell && !closed) quoted = true;
    else if (c === "," || c === "\n" || c === "\r") {
      row.push(cell); cell = ""; closed = false;
      if (c !== ",") {
        if (row.some(value => value !== "")) rows.push(row);
        row = [];
        if (c === "\r" && csv[i + 1] === "\n") i++;
      }
    } else {
      if (closed || c === '"') throw new Error("Invalid CSV quoting");
      cell += c;
    }
  }
  if (quoted) throw new Error("Unclosed CSV quote");
  if (cell || row.length || closed) { row.push(cell); rows.push(row); }
  if (rows.shift()?.join(",") !== "sku,description_en,description_sw,source")
    throw new Error("Unexpected CSV header");
  const seen = new Set();
  const records = rows.map(values => {
    if (values.length !== 4) throw new Error("Invalid CSV row");
    const [sku, en, sw, source] = values.map(value => value.trim());
    if (!/^[A-Z0-9][A-Z0-9-]*$/.test(sku) || !en || !sw || !source || seen.has(sku))
      throw new Error("Invalid or duplicate CSV SKU/description");
    seen.add(sku);
    return { sku, en, sw };
  });
  if (records.length !== 95) throw new Error("Expected 95 approved products");
  return records;
}

// Entire preflight completes before any write. Injectable DB enables offline tests.
export async function loadDescriptions(db, records, dryRun = false) {
  const plan = [];
  for (const record of records) {
    const product = await db.from("products").select("id,display_name").eq("sku", record.sku).maybeSingle();
    if (product.error || !product.data?.id || !product.data.display_name?.trim())
      throw new Error("SKU lookup failed; no writes started");
    const existing = await db.from("product_content").select("locale,description")
      .eq("product_id", product.data.id).in("locale", ["en", "sw"]);
    if (existing.error) throw new Error("Content lookup failed; no writes started");
    for (const locale of ["en", "sw"]) {
      const current = existing.data?.find(value => value.locale === locale);
      if (current?.description === record[locale]) continue;
      plan.push({ productId: product.data.id, locale, description: record[locale],
        exists: !!current, name: product.data.display_name });
    }
  }
  const counts = { products: records.length, updates: plan.filter(p => p.exists).length,
    inserts: plan.filter(p => !p.exists).length, unchanged: records.length * 2 - plan.length, written: 0 };
  if (dryRun) return counts;
  for (const change of plan) {
    // Existing rows: description ONLY. Inserts require identity + mandatory name;
    // never upsert, which could overwrite an existing name or usage_notes.
    const result = change.exists
      ? await db.from("product_content").update({ description: change.description })
        .eq("product_id", change.productId).eq("locale", change.locale).select("product_id")
      : await db.from("product_content").insert({ product_id: change.productId,
        locale: change.locale, name: change.name, description: change.description }).select("product_id");
    if (result.error || result.data?.length !== 1)
      throw new Error(`Description write failed after ${counts.written} writes; partial application possible`);
    counts.written++;
  }
  return counts;
}

async function main() {
  const args = process.argv.slice(2);
  if (args.some(arg => arg !== "--dry-run") || args.length > 1) throw new Error("Usage: node scripts/load-descriptions.mjs [--dry-run]");
  const records = parseDescriptions(await readFile(new URL("../docs/content/descriptions-final.csv", import.meta.url), "utf8"));
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Required Supabase environment variables missing");
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  console.log(JSON.stringify(await loadDescriptions(db, records, args.includes("--dry-run"))));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(() => { console.error("Description load failed; partial application possible if writes began. Review before retrying."); process.exitCode = 1; });
}
