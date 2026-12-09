export class RequiredScenarios {
  constructor(ids) {
    if (!ids.length || new Set(ids).size !== ids.length) throw new Error("Invalid required scenario manifest");
    this.scenarios = new Map(ids.map(id => [id, { id, status: "BLOCKED", reason: "not executed" }]));
    this.captures = 0;
  }
  record(id, status, reason = "") {
    if (!this.scenarios.has(id) || !["PASS", "FAIL", "BLOCKED", "SKIPPED"].includes(status)) throw new Error("Invalid scenario result");
    const previous = this.scenarios.get(id);
    // Once a scenario failed, a later capture cannot erase that failure.
    if (previous.status === "FAIL") return;
    this.scenarios.set(id, { id, status, reason });
  }
  async capture(takeScreenshot) {
    await takeScreenshot();
    this.captures += 1;
  }
  summary(problemCount = 0) {
    const scenarios = [...this.scenarios.values()];
    const count = (status) => scenarios.filter(s => s.status === status).length;
    const status = problemCount || count("FAIL") ? "FAIL" :
      scenarios.some(s => s.status !== "PASS") ? "BLOCKED" : "PASS";
    return { status, required: scenarios.length, executed: count("PASS") + count("FAIL"),
      passed: count("PASS"), failed: count("FAIL"), blocked: count("BLOCKED"),
      skipped: count("SKIPPED"), captures: this.captures, problems: problemCount, scenarios };
  }
}
