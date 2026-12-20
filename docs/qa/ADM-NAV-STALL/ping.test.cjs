// node --test docs/qa/ADM-NAV-STALL/ping.test.cjs
// Exercise the installed App Router scheduler, without mounting a browser.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const transform = require("../../../scripts/admin-react-ping.cjs");

const source = fs.readFileSync(path.join(path.dirname(require.resolve("next/package.json")),
  "dist/compiled/react-dom/cjs/react-dom-client.production.js"), "utf8");
const built = transform(source);

function ping(code, { admin = true, rendering = true, status = 4 } = {}) {
  const root = { pingCache: null, suspendedLanes: 2048, pingedLanes: 0, warmLanes: 2048 };
  const state = {
    workInProgressRoot: root,
    workInProgressRootRenderLanes: 2048,
    workInProgressRootExitStatus: status,
    workInProgressSuspendedRetryLanes: 0,
    workInProgressRootPingedLanes: 0,
    executionContext: rendering ? 2 : 0,
    document: { body: { classList: { contains: name => admin && name === "admin-root" } } },
    prepareFreshStack() { state.restarts++; },
    ensureRootIsScheduled() { state.scheduled++; },
    restarts: 0, scheduled: 0,
  };
  const fn = code.slice(code.indexOf("function pingSuspendedRoot("), code.indexOf("function retryTimedOutBoundary("));
  vm.runInNewContext(fn + "\npingSuspendedRoot(workInProgressRoot, {}, 2048)", state);
  return [state.workInProgressRootPingedLanes, state.restarts, state.scheduled];
}

test("admin retains the render-phase ping instead of dropping it", () => {
  assert.deepEqual(ping(source), [0, 0, 1]);
  assert.deepEqual(ping(built), [2048, 0, 1]);
});

test("storefront, normal retries and out-of-render restarts keep their original semantics", () => {
  for (const scenario of [{ admin: false }, { rendering: false }, { status: 0 }]) {
    assert.deepEqual(ping(built, scenario), ping(source, scenario));
  }
});

test("scheduler drift requires review", () => {
  assert.throws(() => transform("unknown version"), /scheduler changed/);
});
