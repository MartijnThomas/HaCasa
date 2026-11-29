import assert from "node:assert/strict";
import { test } from "node:test";
import { pillInPlacement, pillPlacement, pillThreshold } from "../src/pill-placement.js";

const threshold = (state, config = {}) => pillThreshold({ entity: "sensor.test", ...config }, { "sensor.test": { state } });

test("legacy and unknown placements stay in the pill row", () => {
  for (const placement of [undefined, null, "", "unexpected", "pill"]) {
    assert.equal(pillPlacement({ placement }), "pill");
    assert.equal(pillInPlacement({ placement }, "header"), false);
  }
  assert.equal(pillInPlacement({ placement: "header" }, "pill"), false);
  assert.equal(pillInPlacement({ placement: "header" }, "header"), true);
  for (const placement of ["header", "pill"]) assert.equal(pillInPlacement({ placement: "both" }, placement), true);
});

test("absent thresholds preserve visibility including unavailable legacy pills", () => {
  for (const state of ["1200", "unknown", "unavailable", undefined]) {
    assert.deepEqual(threshold(state), { configured: false, valid: true, visible: true });
    assert.equal(threshold(state, { thresholdBelow: "", thresholdAbove: null }).configured, false);
  }
});

test("thresholds use strict bounds and combine lower and upper with OR", () => {
  const config = { thresholdBelow: 30, thresholdAbove: 60 };
  for (const [state, visible] of [[29.9, true], [30, false], [45, false], [60, false], [60.1, true]]) {
    assert.equal(threshold(String(state), config).visible, visible);
  }
  assert.equal(threshold("1200", { thresholdAbove: 1000 }).visible, true);
  assert.equal(threshold("800", { thresholdAbove: 1000 }).visible, false);
  assert.equal(threshold("-0.1", { thresholdBelow: 0 }).visible, true);
  assert.equal(threshold("0", { thresholdBelow: 0 }).visible, false);
  assert.equal(threshold(" 12.5 ", { thresholdAbove: "12" }).visible, true);
});

test("invalid, missing and non-numeric states never produce threshold alerts", () => {
  for (const state of [undefined, null, "", " ", "unknown", "unavailable", "NaN", "Infinity", "1200ppm", false]) {
    assert.equal(threshold(state, { thresholdAbove: 0 }).visible, false);
  }
  assert.equal(pillThreshold({ entity: "sensor.missing", thresholdBelow: 30 }, {}).visible, false);
});

test("invalid bounds fail closed without rewriting saved settings", () => {
  for (const config of [{ thresholdAbove: "bad" }, { thresholdAbove: Infinity }, { thresholdBelow: true }, { thresholdBelow: " " }, { thresholdBelow: 60, thresholdAbove: 30 }, { thresholdBelow: 30, thresholdAbove: 30 }]) {
    const pill = Object.freeze({ entity: "sensor.test", ...config });
    assert.deepEqual(pillThreshold(pill, {}), { configured: true, valid: false, visible: false });
  }
});
