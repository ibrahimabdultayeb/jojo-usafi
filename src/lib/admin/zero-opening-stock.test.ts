import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { zeroOpeningStock, readConfig, REASON } from "../../../scripts/zero-opening-stock.mjs";

type Row = { product_id: string; location_code: string; on_hand: number; reserved: number };
const row = (product_id = "fixture-1", on_hand = 26, reserved = 0, location_code = "main"): Row =>
  ({ product_id, location_code, on_hand, reserved });
function fake(rows: Row[] = [row()], options: {
  drift?: boolean; role?: string; active?: boolean; authFail?: boolean; readFail?: boolean;
  rpcFail?: string; race?: "before" | "during"; postDrift?: boolean; failZero?: boolean;
} = {}) {
  const ledger = new Map(rows.map(r => [r.product_id + "/" + r.location_code, { ...r }]));
  const movements: { actor: string; reason: string; delta: number; kind: string }[] = [];
  const auth = {
    signInWithPassword: vi.fn(async () => ({ data: { user: { id: "fixture-auth-owner" } }, error: options.authFail ? {} : null })),
    signOut: vi.fn(async () => ({ error: null })),
  };
  const db = {
    auth, movements,
    from: (table: string) => {
      const filters: Record<string, unknown> = {};
      let start = 0, end = Infinity;
      function result() {
        if (table === "admin_profiles") return { data: { id: "fixture-profile-owner", role: options.role ?? "owner", active: options.active ?? true }, error: null };
        let data: object[] = rows.map(r => ({ ...r }));
        if (table === "inventory_ledger_check") data = rows.map(r => {
          const l = ledger.get(r.product_id + "/" + r.location_code)!;
          return { ...r, ledger_on_hand: l.on_hand, ledger_reserved: l.reserved,
            matches: !(options.drift || (options.postDrift && movements.length)) };
        });
        const count = data.length;
        return { data: data.slice(start, end + 1), count, error: options.readFail ? {} : null };
      }
      const query = {
        select: () => query, order: () => query,
        eq: (key: string, value: unknown) => { filters[key] = value; return query; },
        range: (a: number, b: number) => { start = a; end = b; return query; },
        single: async () => {
          if (table === "admin_profiles") return result();
          const r = rows.find(r => r.product_id === filters.product_id && r.location_code === filters.location_code)!;
          if (options.race === "before") { r.reserved = 1; ledger.get(r.product_id + "/" + r.location_code)!.reserved = 1; }
          return { data: { ...r }, error: null };
        },
        then: (resolve: (value: unknown) => void) => Promise.resolve(result()).then(resolve),
      };
      return query;
    },
    rpc: vi.fn(async (name: string, args: { p_product_id: string; p_counted: number; p_reason: string }) => {
      expect(name).toBe("jojo_count_stock");
      expect(args.p_counted).toBe(0);
      const r = rows.find(r => r.product_id === args.p_product_id && r.location_code === "main")!;
      if (options.race === "during") {
        r.reserved = 1; ledger.get(r.product_id + "/" + r.location_code)!.reserved = 1;
        return { data: null, error: { code: "23514" } };
      }
      if (options.rpcFail) return { data: null, error: { code: options.rpcFail, message: "never expose raw secrets" } };
      const delta = -r.on_hand;
      if (!options.failZero) {
        r.on_hand = 0; ledger.get(r.product_id + "/" + r.location_code)!.on_hand = 0;
      }
      movements.push({ actor: "fixture-profile-owner", reason: args.p_reason, delta, kind: "stock_count" });
      return { data: { on_hand: 0, reserved: 0, changed: true }, error: null };
    }),
  };
  return db;
}
const credentials = { email: "owner@fixture.invalid", password: "FAKE-TEST-PASSWORD" };

describe("BE-16 offline opening stock reset", () => {
  it("dry run signs in as Owner and returns counts without RPC writes", async () => {
    const db = fake([row(), row("fixture-2", 33), row("zero", 0)]);
    const result = await zeroOpeningStock(db, { ...credentials, dryRun: true });
    expect(result.counts).toMatchObject({ rows_to_change: 2, total_units_removed: 59 });
    expect(db.auth.signInWithPassword).toHaveBeenCalledWith(credentials);
    expect(db.rpc).not.toHaveBeenCalled();
    expect(db.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });
  it("counts to zero with exact reason and is idempotent", async () => {
    const db = fake([row(), row("fixture-2", 98), row("zero", 0)]);
    const first = await zeroOpeningStock(db, credentials);
    expect(first.verified).toBe(true);
    expect(first.changed).toBe(2);
    expect(db.movements).toEqual([26, 98].map(n => ({
      actor: "fixture-profile-owner", reason: REASON, delta: -n, kind: "stock_count",
    })));
    const second = await zeroOpeningStock(db, credentials);
    expect(second.verified).toBe(true);
    expect(second.changed).toBe(0);
    expect(db.rpc).toHaveBeenCalledTimes(2);
  });
  it("skips reserved rows, lists them and fails the all-zero verification", async () => {
    const db = fake([row(), row("reserved", 33, 3)]);
    const result = await zeroOpeningStock(db, credentials);
    expect(result.skipped).toMatchObject([{ product_id: "reserved", reserved: 3 }]);
    expect(result.changed).toBe(1);
    expect(result.verified).toBe(false);
    expect(result.remaining).toMatchObject([{ on_hand: 33, reserved: 3 }]);
  });
  it.each(["before", "during"] as const)("never releases a reservation arriving %s RPC", async race => {
    const db = fake([row()], { race });
    const result = await zeroOpeningStock(db, credentials);
    expect(result.verified).toBe(false);
    expect(result.skipped).toHaveLength(1);
    expect(db.movements).toHaveLength(0);
  });
  it("reports unsupported locations without counting their main row by mistake", async () => {
    const db = fake([row("same", 3), row("same", 9, 0, "van")]);
    const result = await zeroOpeningStock(db, credentials);
    expect(result.unsupported).toMatchObject([{ location_code: "van" }]);
    expect(result.verified).toBe(false);
    expect(db.rpc).toHaveBeenCalledTimes(1);
  });
  it.each([{ drift: true }, { readFail: true }, { role: "manager" }, { active: false }, { authFail: true }])(
    "fails closed before any RPC for invalid access/read/ledger state %j", async options => {
      const db = fake([row()], options);
      await expect(zeroOpeningStock(db, credentials)).rejects.toThrow();
      expect(db.rpc).not.toHaveBeenCalled();
    });
  it("does not accept empty inventory as success", async () => {
    await expect(zeroOpeningStock(fake([]), credentials)).rejects.toThrow("Empty");
  });
  it("paginates beyond one API page", async () => {
    const result = await zeroOpeningStock(fake(Array.from({ length: 405 }, (_, i) => row("p" + i, 1))), { ...credentials, dryRun: true });
    expect(result.counts.rows_to_change).toBe(405);
  });
  it("verifies actual quantities, not only the RPC response", async () => {
    const result = await zeroOpeningStock(fake([row()], { failZero: true }), credentials);
    expect(result.verified).toBe(false);
    expect(result.remaining).toHaveLength(1);
  });
  it("fails on post-apply ledger drift", async () => {
    await expect(zeroOpeningStock(fake([row()], { postDrift: true }), credentials)).rejects.toThrow("Ledger drift");
  });
  it("reports known RPC restrictions without leaking raw API messages or falling back", async () => {
    const db = fake([row()], { rpcFail: "42501" });
    const result = await zeroOpeningStock(db, credentials);
    expect(result.verified).toBe(false);
    expect(result.failures?.[0].reason).toContain("permission");
    expect(JSON.stringify(result)).not.toContain("never expose");
    expect(db.movements).toEqual([]);
  });
  it("permits only an anon JWT and never reads service-role credentials", () => {
    const jwt = (role: string) => "header." + Buffer.from(JSON.stringify({ role })).toString("base64url") + ".signature";
    const env = { SUPABASE_URL: "http://127.0.0.1:54321", SUPABASE_ANON_KEY: jwt("anon"), OWNER_EMAIL: credentials.email, OWNER_PASSWORD: credentials.password };
    expect(readConfig(env).url).toBe(env.SUPABASE_URL);
    expect(() => readConfig({ ...env, SUPABASE_ANON_KEY: jwt("service_role") })).toThrow("anon JWT");
    expect(() => readConfig({ ...env, SUPABASE_URL: "http://remote.invalid" })).toThrow("HTTPS");
  });
  it("script has no direct table write and official SQL ties ledger actor to signed-in profile", () => {
    const source = readFileSync("scripts/zero-opening-stock.mjs", "utf8");
    expect(source).not.toMatch(/\.(update|insert|upsert|delete)\(/);
    const sql = readFileSync("supabase/migrations/20260909140000_commerce.sql", "utf8");
    const count = sql.slice(sql.indexOf("create or replace function public.jojo_count_stock("));
    expect(count).toContain("v_admin uuid := public.jojo_admin_id()");
    expect(count).toContain("'stock_count', v_delta, 0");
    expect(count).toContain("btrim(p_reason), 'staff', v_admin");
  });
});
