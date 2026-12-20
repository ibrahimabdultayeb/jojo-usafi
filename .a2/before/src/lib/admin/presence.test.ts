import { expect, it } from "vitest";
import { activityLabel, dueForActivity } from "./presence";

it("allows first activity and refreshes at the five-minute boundary", () => {
  const last = "2026-12-18T12:00:00Z";
  const start = Date.parse(last);
  expect(dueForActivity(null, start)).toBe(true);
  expect(dueForActivity(last, start + 299999)).toBe(false);
  expect(activityLabel(last, start + 299999)).toBe("Active now");
  expect(dueForActivity(last, start + 300000)).toBe(true);
  expect(activityLabel(last, start + 300000)).toBe("Last seen 5 minutes ago");
  expect(activityLabel(last, start + 3600000)).toBe("Last seen 1 hour ago");
  expect(activityLabel(null, start)).toBe("No recorded activity");
});
