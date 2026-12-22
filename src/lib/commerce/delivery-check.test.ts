import { expect, it } from "vitest";
import { deliveryCheckIssue } from "./delivery-check";

it("only asks for another quote for a failed check on a selected area", () => {
  expect(deliveryCheckIssue("", null)).toBeNull();
  expect(deliveryCheckIssue("local", undefined)).toBeNull();
  expect(deliveryCheckIssue("local", null)).toBe("checkUnavailable");
  const zone = { slug: "local", id: "1", name: "Local", fee_tzs: 0, free_delivery: true };
  const quote = { ok: true, zone, problems: [] };
  expect(deliveryCheckIssue("other", quote)).toBe("checkUnavailable");
  expect(deliveryCheckIssue("local", quote)).toBeNull();
  expect(deliveryCheckIssue("local", {
    ok: false, zone: null, problems: [{ kind: "zone_unavailable", message: "Area" }],
  })).toBe("areaUnavailable");
  expect(deliveryCheckIssue("local", {
    ok: false, zone, problems: [{ kind: "insufficient_stock", message: "Stock" }],
  })).toBeNull();
});
