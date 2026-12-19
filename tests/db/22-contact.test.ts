import { describe, expect, it } from "vitest";
import { anonClient, serviceClient, signIn } from "./support";
import { EMAIL, ID, TEST_PHONE } from "./fixtures";

describe.runIf(process.env.QA_DB_LOCAL === "1")("AUDIT2-C local only", () => {
  async function order(placed_at: string) {
    const { data } = await serviceClient().from("orders").insert({
      customer_id: ID.customer, customer_name: "Local issue fixture",
      customer_phone_e164: TEST_PHONE, delivery_zone_name: "Local",
      delivery_address: "Local", subtotal_tzs: 0, delivery_fee_tzs: 0,
      discount_tzs: 0, total_tzs: 0, payment_preference: "cash_on_delivery", placed_at,
    }).select("id,order_number").single().throwOnError();
    return data!;
  }

  it("keeps wrong, expired and throttled reports indistinguishable and caps concurrent submissions", async () => {
    const anon = anonClient();
    const fresh = await order(new Date().toISOString());
    const old = await order(new Date(Date.now() - 15 * 86400000).toISOString());
    const args = { p_order_number: " " + fresh.order_number.toLowerCase() + " ",
      p_phone: "0" + TEST_PHONE.slice(-9), p_kind: "wrong_item" as const, p_message: "Local test" };
    for (const change of [{ p_phone: "+255" + (TEST_PHONE[4] === "6" ? "7" : "6") + TEST_PHONE.slice(-8) },
      { p_order_number: old.order_number }, { p_order_number: "unknown" },
      { p_message: " " }, { p_message: "x".repeat(1001) }]) {
      expect((await anon.rpc("jojo_report_order_issue", { ...args, ...change }).throwOnError()).data).toBe(true);
    }
    const staff = await signIn(EMAIL.staff);
    const read = () => staff.from("order_issues").select("*").in("order_id", [fresh.id, old.id]).throwOnError();
    expect((await read()).data).toEqual([]);
    const results = await Promise.all(Array.from({length: 6}, () =>
      anon.rpc("jojo_report_order_issue", args).throwOnError()));
    expect(results.every(r => r.data === true)).toBe(true);
    const rows = (await read()).data!;
    expect(rows).toHaveLength(3);
    expect(rows.every(r => r.order_id === fresh.id && r.status === "open")).toBe(true);
    expect((await anon.from("order_issues").select()).error).toBeTruthy();
    const customer = await signIn(EMAIL.nobody);
    expect((await customer.from("order_issues").select().throwOnError()).data).toEqual([]);
    const id = rows[0].id;
    expect((await customer.from("order_issues").update({status:"resolved"}).eq("id",id).select().throwOnError()).data).toEqual([]);
    expect((await staff.from("order_issues").update({message:"edit"}).eq("id",id)).error).toBeTruthy();
    const result = await staff.from("order_issues").update({status:"resolved"}).eq("id",id).select().single().throwOnError();
    expect(result.data?.resolved_by).toBe((await staff.auth.getUser()).data.user?.id);
    expect(result.data?.resolved_at).toBeTruthy();
    expect((await staff.from("order_issues").update({status:"open"}).eq("id",id).select().throwOnError()).data).toEqual([]);
  });

  it("permits only expected social hosts and rejects stale, staff and anonymous writes", async () => {
    const manager = await signIn(EMAIL.manager);
    const owner = await signIn(EMAIL.owner);
    const staff = await signIn(EMAIL.staff);
    const current = async () => (await owner.from("shop_settings").select("updated_at").single().throwOnError()).data!.updated_at;
    const args = { p_version: await current(), p_instagram: "https://www.instagram.com/local-fixture/",
      p_facebook: null, p_tiktok: null };
    for (const client of [staff, anonClient()]) {
      expect((await client.rpc("jojo_save_social_links", args)).error).toBeTruthy();
    }
    for (const url of ["http://instagram.com/x","https://instagram.com.evil.test/x","https://instagram.com@evil.test"]) {
      expect((await manager.rpc("jojo_save_social_links", {...args,p_instagram:url})).error?.code).toBe("23514");
    }
    expect((await manager.rpc("jojo_save_social_links", args).throwOnError()).data).toBeTruthy();
    expect((await owner.rpc("jojo_save_social_links", args).throwOnError()).data).toBeNull();
    expect((await anonClient().from("shop_settings").select("instagram_url").single().throwOnError()).data?.instagram_url).toBe(args.p_instagram);
    await owner.rpc("jojo_save_social_links", {...args, p_version:await current(), p_instagram:null}).throwOnError();
  });
});
