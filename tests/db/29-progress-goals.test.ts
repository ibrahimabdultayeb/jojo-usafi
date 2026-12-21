import { beforeAll, describe, expect, it } from "vitest";
import { EMAIL } from "./fixtures";
import { anonClient, signIn } from "./support";
import { addDays, weekStart } from "@/lib/admin/progress/calendar";

// Real user sessions on the disposable local reset only.
describe.runIf(process.env.QA_DB_LOCAL === "1")("S9 goals", () => {
  let owner: ReturnType<typeof anonClient>, manager: typeof owner, staff: typeof owner, other: typeof owner;
  const goal = { metric: "completedOrders", period: "month", target: 60, starts_on: "" };
  const read = async (db: typeof owner) =>
    (await db.rpc("jojo_progress_goals").throwOnError()).data as {
      today: string; goals: { metric: string; target: number; startsOn: string }[];
    };

  beforeAll(async () => {
    [owner, manager, staff, other] = await Promise.all([EMAIL.owner, EMAIL.manager, EMAIL.staff, EMAIL.nobody].map(signIn));
    goal.starts_on = (await read(owner)).today.slice(0, 7) + "-01";
  });

  it("only lets an active owner insert, with the database assigning the actor and time", async () => {
    for (const client of [manager, staff, other, anonClient()]) {
      const { error } = await client.from("progress_goals").insert(goal);
      expect(error?.code).toBe("42501");
    }
    for (const client of [other, anonClient()]) {
      const result = await client.rpc("jojo_progress_goals");
      expect(result.error?.code).toBe("42501");
      expect(result.data).toBeNull();
    }
    expect((await owner.from("progress_goals").insert({ ...goal, created_at: new Date().toISOString() })).error?.code).toBe("42501");
    await owner.from("progress_goals").insert(goal).throwOnError();
  });

  it("ends the old revision, preserves history, audits both saves and ignores an exact retry", async () => {
    for (let i = 0; i < 2; i++) await owner.from("progress_goals").insert({ ...goal, target: 75 }).throwOnError();
    const rows = (await owner.from("progress_goals").select("*").eq("metric", goal.metric)
      .order("created_at").throwOnError()).data!;
    expect(rows.map(r => r.target)).toEqual([60, 75]);
    const log = (await owner.from("audit_events").select("actor_admin_id,entity_id,before_data,after_data")
      .eq("action", "goal.set").throwOnError()).data!;
    expect(log).toHaveLength(2);
    expect(log.find(e => e.entity_id === rows[1].id)).toMatchObject({
      actor_admin_id: rows[1].set_by, before_data: { target: 60 }, after_data: { target: 75 },
    });
    expect((await read(staff)).goals).toEqual([{ metric: goal.metric, period: "month", target: 75, startsOn: goal.starts_on }]);
    for (const db of [owner, manager]) {
      expect((await db.from("progress_goals").update({ target: 1 }).eq("id",rows[0].id)).error?.code).toBe("42501");
      expect((await db.from("progress_goals").delete().eq("id",rows[0].id)).error?.code).toBe("42501");
    }
  });

  it("hides money from order staff across the report, raw versions and Activity Log", async () => {
    await owner.from("progress_goals").insert({ ...goal, metric: "productSales", target: 1647382 }).throwOnError();
    expect((await read(manager)).goals).toContainEqual(expect.objectContaining({ metric: "productSales", target: 1647382 }));
    expect(JSON.stringify(await read(staff))).not.toMatch(/productSales|1647382/);
    expect((await staff.from("progress_goals").select("*").throwOnError()).data).toEqual([]);
    expect((await staff.from("audit_events").select("*").eq("action","goal.set").throwOnError()).data).toEqual([]);
  });

  it("keeps scheduled changes separate and rejects past, off-boundary and invalid goals", async () => {
    const today = (await read(owner)).today;
    const week = { ...goal, period: "week", starts_on: weekStart(today), metric: "timeToConfirm" };
    await owner.from("progress_goals").insert([week, { ...week, target: 30, starts_on: addDays(week.starts_on,7) }]).throwOnError();
    expect((await read(manager)).goals.filter(g => g.metric === week.metric).map(g => g.target)).toEqual([60,30]);
    for (const patch of [{ target: 0 }, { metric: "conversion", target: 10001 }, { metric: "fake" },
      { period: "day" }, { starts_on: addDays(week.starts_on,-7) }, { starts_on: addDays(week.starts_on,1) }]) {
      expect((await owner.from("progress_goals").insert({ ...week, ...patch })).error).toBeTruthy();
    }
  });
});
