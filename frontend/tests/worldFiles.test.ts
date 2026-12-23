import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { unzipSync, strFromU8 } from "fflate";
import { observations } from "../src/features/market/lib/observations.ts";
import { startWorld, simulateWorld } from "../src/features/market/lib/world.ts";
import { parseWorld } from "../src/features/market/lib/worldSimulation.ts";
import { worldSnapshot, worldArchive, worldCategories } from "../src/features/market/lib/worldExport.ts";

const example = readFileSync("../docs/examples/wheat-2023.json","utf8");
const all = Object.keys(worldCategories);
for (const row of observations) test("v2 round trip "+row.market+row.year,()=>{
  const state = {...startWorld(row),display:parseWorld(example).display};
  state.scenario.demandShift = row.quantity/10;
  state.scenario.supplyElasticity = .55;
  state.trade = {...state.trade,open:true,worldPrice:row.price*.8,tariff:row.price*.05,quotaEnabled:true};
  for (const kind of ["Ceiling","Floor","Tax","Subsidy"]) {
    state.policy = ["Tax","Subsidy"].includes(kind) ? {kind,amount:row.price/10} : {kind,price:row.price};
    const data = worldSnapshot(state,all);
    const json = JSON.stringify(data);
    assert.ok(json.length < 5000000);
    const restored = parseWorld(json);
    assert.deepEqual(simulateWorld(restored).rows,simulateWorld(state).rows);
    assert.equal(restored.row.supply,row.supply);
    assert.equal(restored.scenario.supplyElasticity,.55);
    assert.ok(data.results.curves.length < 135);
    assert.equal(data.results.comparison[0].baseline,row.price);
  }
});
test("example and CSV categories",()=>{
  const state=parseWorld(example);
  assert.equal(state.row.demand,-.4);
  assert.equal(state.scenario.supplyShift,-181.1977);
  const files=unzipSync(worldArchive(state,all));
  assert.equal(Object.keys(files).length,5);
  assert.match(strFromU8(files["marketlab-comparison.csv"]),/million bushels/);
  assert.match(strFromU8(files["marketlab-assumptions.csv"]),/user_assumed/);
  assert.deepEqual(Object.keys(unzipSync(worldArchive(state,["sources"]))),["marketlab-sources.csv"]);
});
test("reject unsupported or conflicting data and ignore saved results",()=>{
  assert.throws(()=>parseWorld("{"));
  for(const mutate of [
    f=>f.schemaVersion=1, f=>f.mode="hypothetical", f=>f.data_sources[0].observation_year=2025,
    f=>f.baseline.price=9, f=>f.simulation_parameters.tax_per_unit=1,
    f=>f.trade.quota=-1, f=>f.modeling_assumptions.demand_elasticity=1,
    f=>f.scenario.demandShift=2, f=>delete f.display,
  ]){
    const f=JSON.parse(example);
    mutate(f);
    assert.throws(()=>parseWorld(JSON.stringify(f)));
  }
  assert.equal(parseWorld(JSON.stringify({...JSON.parse(example),results:{price:42}})).anchor.price,6.96);
});
