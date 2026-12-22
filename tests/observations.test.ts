import test from "node:test";
import assert from "node:assert/strict";
import { lookup, markets, years, validEstimates } from "../src/features/market/lib/observations.ts";
import { solve, defaults } from "../src/features/market/lib/market.ts";

test("All 15 snapshots reproduce their observed point and elasticities", () => {
  assert.equal(markets.length * years.length, 15);
  for (const market of markets)
    for (const year of years) {
      const o = lookup(market, year);
      assert.ok(o);
      for (const url of [o.priceUrl, o.quantityUrl, o.study])
        assert.equal(new URL(url).protocol, "https:");
      const m = solve(
        {
          ...defaults,
          demandElasticity: -o.demand,
          supplyElasticity: o.supply,
        },
        o,
      );
      for (const [curve, e] of [
        [m.demand, o.demand],
        [m.supply, o.supply],
      ] as const) {
        assert.equal(curve(o.price), o.quantity);
        assert.ok(
          Math.abs((curve(o.price * 1.01) / o.quantity - 1) * 100 - e) < 1e-10,
        );
      }
    }
  assert.equal(lookup("Gasoline", 2023)?.quantity, (3264918 * 42) / 1000);
});
test("Reject invalid or ambiguous observations and elasticity signs", () => {
  const o = lookup("Wheat", 2021)!;
  assert.equal(lookup("Wheat", 2020), undefined);
  assert.equal(lookup("Wheat", 2021, "Canada"), undefined);
  for (const data of [
    [o, o],
    [{ ...o, price: NaN }],
    [{ ...o, quantity: 0 }],
    [{ ...o, study: "" }],
  ])
    assert.equal(lookup("Wheat", 2021, o.country, data), undefined);
  for (const [d, s] of [
    [0, 1],
    [1, 1],
    [-1, -1],
    [-1, Infinity],
    [NaN, 1],
  ])
    assert.equal(validEstimates(d, s), false);
});
