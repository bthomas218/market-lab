import test from "node:test";
import assert from "node:assert/strict";
import { observations } from "../src/features/market/lib/observations.ts";
import { startWorld, simulateWorld, surplusSummary } from "../src/features/market/lib/world.ts";

for (const row of observations) test(row.market + " " + row.year, () => {
  const state = startWorld(row);
  const initial = simulateWorld(state);
  assert.ok(initial.valid);
  for (const [,a,b] of initial.rows) assert.equal(a,b);
  const slope = state.anchor.demandSlope;
  const shifted = simulateWorld({...state, scenario:{...state.scenario,
    demandShift:row.quantity/20, demandElasticity:-2*row.demand}});
  assert.ok(shifted.market.price > row.price);
  assert.equal(shifted.market.demandSlope, slope*2);
  assert.equal(state.anchor.demandSlope,slope);
  assert.equal(state.anchor.price,row.price);
  const tax = simulateWorld({...state,policy:{kind:"Tax",amount:row.price/10}});
  assert.ok(tax.unit && tax.unit.traded < row.quantity);
  assert.equal(simulateWorld({...state,policy:{kind:"Ceiling",price:row.price/2}}).outcome?.status,"Shortage");
  const trade = {...state.trade,open:true,worldPrice:row.price/2,tariff:row.price/10};
  assert.ok(simulateWorld({...state,trade}).t!.tariffRevenue > 0);
  const capped = simulateWorld({...state,trade:{...trade,quotaEnabled:true,quota:0}});
  assert.equal(capped.t?.imports,0);
  assert.ok(capped.t?.quotaBinding);
  assert.deepEqual(simulateWorld(startWorld(row)).rows,initial.rows);
});

test("surplus feedback follows the baseline, tax and import scenarios", () => {
  const state = startWorld(observations[0]);
  assert.match(surplusSummary(simulateWorld(state).rows), /Consumer and producer surplus match the baseline/);
  const tax = simulateWorld({...state, policy: {kind: "Tax", amount: state.row.price / 10}});
  assert.match(surplusSummary(tax.rows), /Consumer surplus falls.*Producer surplus falls/);
  const imports = simulateWorld({...state, trade: {...state.trade, open: true, worldPrice: state.row.price / 2}});
  assert.match(surplusSummary(imports.rows), /Consumer surplus rises.*Producer surplus falls/);
});
