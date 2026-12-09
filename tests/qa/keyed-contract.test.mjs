import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import ts from "typescript";
import { fixtureCheckoutIntent, fixturePlacedOrderSchema } from "../../scripts/lib/checkout-attempt-contract.mjs";
import { orderAttemptJournal } from "../../scripts/lib/order-attempt-journal.mjs";
import { newFixtureRun } from "../../scripts/lib/run-fixtures.mjs";

test("scripts contain no unkeyed placement name (including comments or fallback paths)", () => {
  const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : entry.isFile() ? [path] : [];
  });
  const offenders = walk(fileURLToPath(new URL("../../scripts", import.meta.url)))
    .filter(file => /jojo_place_order(?!_attempt)\b/.test(readFileSync(file, "utf8")));
  assert.deepEqual(offenders, []);
});
function tsModule(path, imports = {}) {
  let code = ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  for (const [from, to] of Object.entries({ zod: import.meta.resolve("zod"), ...imports })) {
    code = code.replaceAll(JSON.stringify(from), JSON.stringify(to));
  }
  return "data:text/javascript;base64," + Buffer.from(code).toString("base64");
}
test("script canonical intent and response validator agree with authoritative Backend TS", async () => {
  const resultUrl = tsModule("../../src/lib/domain/result.ts");
  const phoneUrl = tsModule("../../src/lib/domain/phone.ts", { "./result": resultUrl });
  const { canonicalCheckoutIntent } = await import(tsModule("../../src/lib/commerce/attempt.ts", { "@/lib/domain/phone": phoneUrl }));
  const { placedOrderSchema } = await import(tsModule("../../src/lib/commerce/attempt-rpc.ts"));
  for (const locale of ["en", "sw"]) {
    const values = { p_items: [{ sku: " bb-1 ", quantity: 2 }, { sku: "AA-1", quantity: 1 }, { sku: "BB-1", quantity: 3 }],
      p_customer_name: " Fixture Customer ", p_customer_phone_e164: "+255700000001",
      p_customer_email: " fixture@example.test ", p_zone_slug: " fixture ",
      p_delivery_address: " Fixture address ", p_delivery_landmark: " Landmark ",
      p_delivery_instructions: " Door ", p_payment_preference: "cash_on_delivery", p_locale: locale };
    const marker = newFixtureRun().marker;
    assert.deepEqual(fixtureCheckoutIntent(values, marker), canonicalCheckoutIntent(values.p_items, {
      fullName: values.p_customer_name, phone: values.p_customer_phone_e164, email: values.p_customer_email,
      zoneSlug: values.p_zone_slug, address: values.p_delivery_address, landmark: values.p_delivery_landmark,
      instructions: values.p_delivery_instructions, note: marker, paymentPreference: values.p_payment_preference, locale,
    }));
  }
  const valid = { order_id: newFixtureRun().runId, order_number: "QA-ISOLATED", state: "unconfirmed",
    subtotal_tzs: 100, delivery_fee_tzs: 0, total_tzs: 100, placed_at: "fixture",
    zone_name: "Fixture", address: "Fixture address", payment_preference: "cash_on_delivery",
    replayed: false, items: [{ sku: "QA-1", name: "Fixture", packSize: null, quantity: 1, lineTotal: 100 }] };
  for (const sample of [valid, { ...valid, replayed: true }, { ...valid, replayed: undefined },
    { ...valid, order_id: "bad" }, { ...valid, order_number: "" }, { ...valid, total_tzs: -1 },
    { ...valid, items: [] }, { ...valid, payment_preference: "unknown" }]) {
    const expected = placedOrderSchema.safeParse(sample), actual = fixturePlacedOrderSchema.safeParse(sample);
    assert.equal(actual.success, expected.success);
    if (actual.success) assert.deepEqual(actual.data, expected.data);
  }
});
test("journal refuses foreign runs, corrupt files and changed receipts; intentional new names get distinct keys", t => {
  const dir = mkdtempSync(join(tmpdir(), "qa-journal-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const run = newFixtureRun(), journal = orderAttemptJournal(dir, run);
  const intent = { note: run.marker };
  const first = journal.prepare("first", intent), second = journal.prepare("second", intent);
  assert.notEqual(first.attemptKey, second.attemptKey);
  assert.equal(journal.prepare("first", intent).attemptKey, first.attemptKey);
  assert.throws(() => orderAttemptJournal(dir, newFixtureRun()), /order-journal/);
  const receipt = { attemptKey: first.attemptKey, order_id: newFixtureRun().runId, order_number: "QA-ONE" };
  journal.confirm(first, receipt);
  journal.confirm(first, receipt);
  assert.throws(() => journal.confirm(first, { ...receipt, order_number: "QA-TWO" }), /order-journal/);
  const file = readdirSync(dir).find(name => name.endsWith(".attempt.json") && JSON.parse(readFileSync(join(dir, name), "utf8")).name === "first");
  writeFileSync(join(dir, file), "{");
  assert.throws(() => journal.prepare("first", intent), /order-journal/);
});
