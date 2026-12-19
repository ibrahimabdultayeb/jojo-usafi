// Offline assertions over recorded animation frames. No server or database access.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const results = {};
for (const id of ["en390", "en1440", "sw390", "sw1440"]) {
  const trials = JSON.parse(readFileSync(new URL(`after-${id}.json`, import.meta.url), "utf8"));
  assert.equal(trials.length, 16);
  for (const { type, i, w, clicks, frames, url, delayed } of trials) {
    const context = `${id} ${type} category ${i}`;
    const [lastClick, target] = clicks.at(-1);
    assert.equal(target, i, context);
    if (type === "rapid") {
      assert.equal(clicks.length, 2);
      assert.notEqual(clicks[0][1], target);
      assert.ok(url.endsWith("?need=kitchen"), context);
    }
    if (type === "fast") assert.equal(delayed, 0);
    if (type === "slow" || type === "long") assert.ok(delayed > 0);
    const full = [];
    let entering = false;
    let exiting = false;
    let finished = false;
    for (const [time, width, button, overlay, indicators, busy, selected, besideSort] of frames) {
      assert.equal(width, w, context);
      assert.ok(!besideSort && indicators.length <= 1, context);
      if (time < lastClick) continue;
      const opaque = ([label, loader]) => label === 0 && loader === 1;
      if (opaque(button) && opaque(overlay) && busy && selected === target) {
        assert.ok(!finished, context + " interrupted");
        assert.deepEqual(indicators, [target]);
        full.push(time);
      } else if (full.length) finished = true;
      if (button[1] > 0 && button[1] < 1) {
        if (full.length) exiting = true;
        else entering = true;
      }
      if (type === "reduced") {
        for (const [label, loader] of [button, overlay]) {
          assert.ok([0, 1].includes(label) && [null, 0, 1].includes(loader), context);
        }
      }
    }
    if (type !== "reduced") assert.ok(entering && exiting, context + " missing fade");
    const duration = full.at(-1) - full[0];
    assert.ok(duration >= 900, context + " " + duration + "ms");
    if (type === "long") assert.ok(full.at(-1) - lastClick >= 1550);
    assert.deepEqual(frames.at(-1).slice(2), [[1, null], [1, null], [], false, target, false], context);
    (results[type] ??= []).push(duration);
  }
}
for (const type of ["fast", "slow", "long", "rapid", "reduced"]) {
  const times = results[type];
  assert.equal(times.length, type === "fast" ? 48 : 4);
  console.log(type, times.length, Math.min(...times), Math.max(...times));
}
