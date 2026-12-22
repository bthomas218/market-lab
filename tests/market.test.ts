import test from "node:test";
import assert from "node:assert/strict";
import { applyLimit, defaults, solve, baseline } from "../src/market.ts";

test("matches the original linear market", () => {
  assert.equal(baseline.demand(0), 100);
  assert.equal(baseline.supply(0), 20);
  assert.equal(baseline.price, 20);
  assert.equal(baseline.quantity, 60);
});

test("demand and supply shifts have opposite price effects", () => {
  const d = solve({ ...defaults, demandShift: 12 });
  const s = solve({ ...defaults, supplyShift: 12 });
  assert.equal(d.priceChange, 15);
  assert.equal(s.priceChange, -15);
  assert.equal(d.quantityChange, 10);
  assert.equal(s.quantityChange, 10);
});

test("elasticity pivots demand and dampens the price response", () => {
  const scenario = { ...defaults, demandElasticity: 2 };
  assert.equal(solve(scenario).quantity, 60);
  assert.equal(solve({ ...scenario, demandShift: 16 }).price, 22);
});

test("all control extremes clear inside the fixed plot", () => {
  for (const demandShift of [-20, 20])
    for (const supplyShift of [-20, 20])
      for (const demandElasticity of [1 / 3, 2])
        for (const supplyElasticity of [1 / 3, 2]) {
          const m = solve({
            demandShift,
            supplyShift,
            demandElasticity,
            supplyElasticity,
          });
          assert.ok(Math.abs(m.supply(m.price) - m.quantity) < 1e-9);
          assert.ok(
            m.price >= 0 &&
              m.price <= 40 &&
              m.quantity >= 0 &&
              m.quantity <= 120,
          );
        }
});

test("binding limits ration trade to the short side", () => {
  const ceiling = applyLimit(baseline, { kind: "Ceiling", price: 15 });
  const floor = applyLimit(baseline, { kind: "Floor", price: 25 });
  assert.deepEqual(
    [ceiling.status, ceiling.demanded, ceiling.supplied],
    ["Shortage", 70, 50],
  );
  assert.deepEqual(
    [floor.status, floor.demanded, floor.supplied],
    ["Surplus", 50, 70],
  );
  for (const o of [ceiling, floor]) {
    assert.equal(o.traded, 50);
    assert.equal(o.gap, 20);
  }
});
test("slack and exactly equal limits preserve equilibrium", () => {
  for (const kind of ["Ceiling", "Floor"] as const) {
    for (const price of [20, kind === "Ceiling" ? 25 : 15]) {
      const o = applyLimit(baseline, { kind, price });
      assert.equal(o.binding, false);
      assert.equal(o.gap, 0);
      assert.equal(o.price, 20);
      assert.equal(o.traded, 60);
    }
  }
});
test("a demand shift can make a ceiling bind", () => {
  const o = applyLimit(solve({ ...defaults, demandShift: 12 }), {
    kind: "Ceiling",
    price: 21,
  });
  assert.equal(o.gap, 8);
  assert.equal(o.traded, 62);
});
test("extreme prices never yield negative trade", () => {
  const m = solve({ ...defaults, demandElasticity: 2, supplyElasticity: 2 });
  for (const kind of ["Ceiling", "Floor"] as const) {
    const o = applyLimit(m, { kind, price: kind === "Ceiling" ? 0 : 40 });
    assert.equal(o.traded, 0);
    assert.equal(o.gap, 180);
  }
});
