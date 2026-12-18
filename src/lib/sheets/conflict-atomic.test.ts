import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BIDIRECTIONAL_FIELDS } from "./columns";
import { CONFLICT_COLUMNS, currentConflictValue } from "./conflict-values";

const sql = readFileSync("supabase/migrations/20261210100000_sheet_conflict_resolve_atomic.sql", "utf8");
describe("ADM-02 pending migration contract (not PostgreSQL execution)", () => {
  it("whitelists exactly the planner's comparable fields in SQL and UI", () => {
    const fields = BIDIRECTIONAL_FIELDS.filter(f => f !== "variantLabel").sort();
    expect(Object.keys(CONFLICT_COLUMNS).sort()).toEqual(fields);
    const whitelist = sql.slice(sql.indexOf("v_column := case"), sql.indexOf("else null end;"));
    expect([...whitelist.matchAll(/when '([^']+)' then/g)].map(m => m[1]).sort()).toEqual(fields);
  });
  it("keeps one hardened RPC and no changes to existing grants/functions", () => {
    expect(sql.match(/create function/g)).toHaveLength(1);
    expect(sql).toContain("set search_path = ''");
    expect(sql).toContain("auth.uid()");
    expect(sql).toContain("public.jojo_manages_catalogue() is not true");
    expect(sql).toContain("where id = p_conflict_id for update");
    expect(sql).toContain("where sku = v_conflict.entity_key for update");
    expect(sql).toContain("from public, anon, service_role;");
    expect(sql).toContain("to authenticated;");
    expect(sql).not.toMatch(/alter table|create or replace|public\.inventory|public\.orders/);
  });
  it("retains prior field agreements and invalidates echo shortcuts", () => {
    expect(sql).toContain("pg_catalog.jsonb_set(v_base, array[v_conflict.field]");
    expect(sql).toContain("db_fingerprint = null, sheet_fingerprint = null");
    expect(sql).not.toContain("exception when");
  });
  it("passes raw displayed values including null, booleans and relationships", () => {
    expect(currentConflictValue({ price_tzs: 11000 }, "priceTzs")).toBe(11000);
    expect(currentConflictValue({ featured: false }, "featured")).toBe(false);
    expect(currentConflictValue({ offer_price_tzs: null }, "offerPriceTzs")).toBeNull();
    expect(currentConflictValue({ brands: { name: "Fixture" } }, "brandName")).toBe("Fixture");
    expect(currentConflictValue({ categories: [{ name: "Fixture" }] }, "categoryName")).toBe("Fixture");
    expect(currentConflictValue({ product_content: [{ locale: "en", description: "New" }] }, "description")).toBe("New");
    expect(currentConflictValue({}, "description")).toBeNull();
  });
});
