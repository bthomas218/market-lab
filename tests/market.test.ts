import test from "node:test";
import assert from "node:assert/strict";
import { applyUnitPolicy, applyLimit, calculateSurplus, defaults, solve, baseline } from "../src/market.ts";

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

test("surplus follows shifts and asymmetric elasticities", () => {
  for (const [changes, consumer, producer] of [
    [{}, 900, 900],
    [{ demandShift: 12 }, 1089, 1089],
    [{ supplyShift: 12 }, 1089, 1089],
    [{ demandElasticity: 1 }, 600, 900],
    [{ supplyElasticity: 1 }, 900, 600],
  ] as const) {
    const market = solve({ ...defaults, ...changes });
    assert.deepEqual(calculateSurplus(market), { consumer, producer });
  }
});

test("binding limits redistribute gains on the 50 units traded", () => {
  for (const [kind, price, consumer, producer] of [
    ["Ceiling", 15, 1125, 625],
    ["Floor", 25, 625, 1125],
  ] as const) {
    const outcome = applyLimit(baseline, { kind, price });
    assert.deepEqual(calculateSurplus(baseline, outcome), { consumer, producer });
  }
});

test("surplus matches integrated gains across control extremes", () => {
  for (const demandShift of [-20, 20])
    for (const supplyShift of [-20, 20])
      for (const demandElasticity of [1 / 3, 2])
        for (const supplyElasticity of [1 / 3, 2]) {
          const m = solve({ demandShift, supplyShift, demandElasticity, supplyElasticity });
          const equilibrium = calculateSurplus(m);
          for (const kind of ["Ceiling", "Floor"] as const)
            for (const price of [0, 15, m.price, 25, 40]) {
              const o = applyLimit(m, { kind, price });
              const result = calculateSurplus(m, o);
              if (!o.binding) assert.deepEqual(result, equilibrium);
              if (!o.traded) assert.deepEqual(result, { consumer: 0, producer: 0 });
              const { consumer, producer } = result;
              assert.ok(consumer >= 0 && producer >= 0);
              const total = consumer + producer;
              assert.ok(total <= equilibrium.consumer + equilibrium.producer + 1e-8);
              // The midpoint rule is exact for linear marginal gains.
              const mid = o.traded / 2;
              const gains = o.traded * (m.demandPrice(mid) - m.supplyPrice(mid));
              assert.ok(Math.abs(total - gains) < 1e-8);
            }
        }
});

test("per-unit policies split prices and update both surplus areas", () => {
  for (const [kind, buyer, seller, quantity, total, gains] of [
    ["Tax", 22, 18, 56, 224, 784],
    ["Subsidy", 18, 22, 64, 256, 1024],
  ] as const) {
    const o = applyUnitPolicy(baseline, { kind, amount: 4 });
    assert.deepEqual([o.buyerPrice, o.sellerPrice, o.traded, o.governmentTotal],
      [buyer, seller, quantity, total]);
    assert.deepEqual(calculateSurplus(baseline, o), { consumer: gains, producer: gains });
    const zero = applyUnitPolicy(baseline, { kind, amount: 0 });
    assert.deepEqual(calculateSurplus(baseline, zero), calculateSurplus(baseline));
    assert.equal(zero.governmentTotal, 0);
  }
});

test("policy prices clear both curves across slider extremes", () => {
  for (const demandShift of [-20, 20])
    for (const supplyShift of [-20, 20])
      for (const demandElasticity of [1 / 3, 2])
        for (const supplyElasticity of [1 / 3, 2])
          for (const kind of ["Tax", "Subsidy"] as const) {
            const m = solve({ demandShift, supplyShift, demandElasticity, supplyElasticity });
            const o = applyUnitPolicy(m, { kind, amount: 10 });
            assert.ok(Math.abs(m.demand(o.buyerPrice) - o.traded) < 1e-8);
            assert.ok(Math.abs(m.supply(o.sellerPrice) - o.traded) < 1e-8);
            assert.ok(Math.abs(o.buyerPrice - o.sellerPrice - (kind === "Tax" ? 10 : -10)) < 1e-8);
            if (demandElasticity < supplyElasticity)
              assert.ok(Math.abs(o.buyerPrice - m.price) > 5);
          }
});
