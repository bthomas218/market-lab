import test from "node:test";
import assert from "node:assert/strict";
import { defaults, solve, baseline } from "../src/market.ts";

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
