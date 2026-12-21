import { describe, expect, it } from "vitest";
import { barLayout, chartScale, column, dayChange, miniPoints } from "./geometry";

describe("paired daily geometry", () => {
  it("includes comparison extrema and removes them when comparison is off", () => {
    const scale = chartScale([-10, 20, null], [-150, 250, 0]);
    expect(scale.ticks).toContain(0);
    expect(scale.y(-150, 188)).toBeLessThanOrEqual(188);
    expect(scale.y(250, 188)).toBeGreaterThanOrEqual(0);
    expect(scale.y(-10, 188)).toBeGreaterThan(scale.y(0, 188));
    expect(chartScale([-10, 20, null]).y(20, 188)).toBeLessThan(scale.y(20, 188));
  });
  it("keeps a finite zero and whole ticks for quiet, unknown and loss-only periods", () => {
    for (const values of [[0, 0], [null], [-1, null, -7], [1, 3, 9]]) {
      const { ticks, y } = chartScale(values);
      expect(ticks.every(Number.isInteger)).toBe(true);
      expect(Number.isFinite(y(0, 188))).toBe(true);
    }
    expect(chartScale([-20, -10]).y(0, 188)).toBe(0);
    expect(chartScale([0, 0]).y(0, 188)).toBe(188);
  });
  it("centres one bar or separates the pair within each slot even on phones", () => {
    for (const count of [1, 7, 30, 60]) {
      const { x, slot, size, center } = barLayout(220, count, true);
      expect(x(0, false)).toBeGreaterThan(size / 2);
      expect(x(0, true) - x(0, false)).toBeGreaterThan(size);
      expect(x(0, true) + size / 2).toBeLessThan(slot);
      expect(barLayout(220, count, false).x(0, false)).toBe(center(0));
    }
  });
  it("keeps the base anchored and morphs through a true flat path", () => {
    const d = [20, 50, 80].map(end => column(20, 10, 50, end));
    expect(d.every(path => path.startsWith("M15 50 L25 50"))).toBe(true);
    expect(new Set(d.map(path => path.replace(/[^A-Z]/g, ""))).size).toBe(1);
    expect(d[1]).toBe("M15 50 L25 50 L25 50 Q25 50 25 50 L15 50 Q15 50 15 50 Z");
  });
  it("breaks the mini at gaps, preserves zeros and centres one day", () => {
    const values = [-1, 0, null, 5, 8], scale = chartScale(values, [30]);
    const { edges, points, zero } = miniPoints(values, scale);
    expect(edges.map(e => e.i)).toEqual([1, 4]);
    expect(points[0].y).toBeGreaterThan(zero);
    expect(points[1].y).toBe(zero);
    expect(points[4].y).toBe(7 + scale.y(8, 40));
    expect(miniPoints([5], scale).points[0].x).toBe("50%");
  });
  it("shows improvement from a loss and never computes a change for missing costs", () => {
    expect(dayChange(-50, -100)).toEqual({ amount: 50, percent: 50 });
    expect(dayChange(0, 0)).toEqual({ amount: 0, percent: null });
    expect(dayChange(10, null)).toBeNull();
    expect(dayChange(null, 10)).toBeNull();
  });
});

it("uses the exact same day centre and scaled height in a mini, label and bar pair", () => {
  for (const days of [1, 7, 30, 61]) {
    const values = Array.from({ length: days }, (_, i) => i === 3 ? null : (i - 2) * 137);
    const scale = chartScale(values, [-900, 11000]);
    const { points, edges } = miniPoints(values, scale);
    const bars = barLayout(713, days, true);
    points.forEach(({ x, y, value }, i) => {
      const midpoint = (bars.x(i, false) + bars.x(i, true)) / 2;
      expect(parseFloat(x) * 7.13).toBeCloseTo(midpoint, 9);
      expect(midpoint).toBeCloseTo(713 * (i + .5) / days, 9);
      expect((y - 7) / 40).toBeCloseTo(scale.y(value ?? 0, 188) / 188, 9);
    });
    for (const edge of edges) {
      expect(edge.last).toBe(points[edge.i - 1]);
      expect(edge.point).toBe(points[edge.i]);
    }
  }
});
