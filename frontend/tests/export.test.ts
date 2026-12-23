import test from "node:test";
import assert from "node:assert/strict";
import { unzipSync, strFromU8 } from "fflate";
import { defaults, baseline, statistics, solve } from "../src/features/market/lib/market.ts";
import {
  parseSimulation,
  initialView,
  type Simulation,
} from "../src/features/market/lib/simulation.ts";
import { all, archive, snapshot } from "../src/features/market/lib/export.ts";

const sim: Simulation = {
  scenario: defaults,
  policy: null,
  display: {
    theme: "dark",
    originalCurves: true,
    equilibriumGuides: false,
    view: initialView,
  },
};
test("welfare and elasticity reflect intervention prices", () => {
  for (const [kind, privateSurplus, totalSurplus] of [
    ["Tax", 1568, 1792],
    ["Subsidy", 2048, 1792],
  ] as const) {
    const s = statistics(baseline, { kind, amount: 4 });
    assert.equal(s.welfare.privateSurplus, privateSurplus);
    assert.equal(s.welfare.totalSurplus, totalSurplus);
    assert.equal(s.welfare.deadweightLoss, 8);
    assert.equal(
      s.elasticity.demandPoint,
      (-2 * s.intervention.buyerPrice) / s.intervention.traded,
    );
  }
  for (const kind of ["Floor", "Ceiling"] as const) {
    assert.equal(
      statistics(baseline, { kind, price: kind === "Floor" ? 25 : 15 }).welfare
        .deadweightLoss,
      50,
    );
    assert.equal(
      statistics(baseline, { kind, price: 20 }).welfare.deadweightLoss,
      0,
    );
  }
  const steep = solve({ ...defaults, supplyElasticity: 2 });
  assert.equal(
    statistics(steep, { kind: "Ceiling", price: 0 }).elasticity.supplyPoint,
    null,
  );
});
test("ZIP contents and curve precision follow selection", () => {
  const scenario = { ...defaults, demandShift: 1 };
  const files = unzipSync(archive(snapshot({ ...sim, scenario }, all)));
  const graph = strFromU8(files["marketlab-graph.csv"]);
  assert.match(graph, /60\.5,20\.25,20\.25/);
  assert.match(graph, /0,50\.5,-10/);
  assert.match(strFromU8(files["marketlab-metrics.csv"]), /"deadweightLoss",0/);
  assert.deepEqual(Object.keys(unzipSync(archive(snapshot(sim, ["curves"])))), [
    "marketlab-graph.csv",
  ]);
  const only = unzipSync(archive(snapshot(sim, ["parameters"])));
  assert.deepEqual(Object.keys(only), ["marketlab-metrics.csv"]);
  assert.match(
    strFromU8(only["marketlab-metrics.csv"]),
    /"Linear curves, efficient rationing/,
  );
});
test("restore settings independently of selected or modified results", () => {
  for (const policy of [
    null,
    { kind: "Tax", amount: 0 },
    { kind: "Subsidy", amount: 4 },
    { kind: "Floor", price: 25 },
    { kind: "Ceiling", price: 12.25 },
  ] as const) {
    const input = { ...sim, policy };
    for (const selected of [all, []]) {
      const data = snapshot(input, selected);
      if (!selected.length) assert.deepEqual(data.results, {});
      assert.deepEqual(
        parseSimulation(JSON.stringify({ ...data, results: { price: 999 } })),
        input,
      );
    }
  }
});
test("invalid simulations rejected", () => {
  const data = snapshot(sim, []);
  assert.throws(() => parseSimulation("{"));
  for (const patch of [
    { schemaVersion: 2 },
    { display: null },
    { scenario: {} },
    { policy: { kind: "Tax", amount: 11 } },
    { policy: { kind: "Other" } },
    { scenario: { ...defaults, demandElasticity: 0.67 } },
  ])
    assert.throws(() => parseSimulation(JSON.stringify({ ...data, ...patch })));
});

test("trade settings round trip and CSV reports actual trade", () => {
  const open = {...sim, trade:{open:true,worldPrice:15,tariff:2}};
  const data = snapshot(open,all);
  assert.deepEqual(parseSimulation(JSON.stringify(data)),open);
  const csv = strFromU8(unzipSync(archive(data))["marketlab-metrics.csv"]);
  assert.match(csv,/"imports",12,"Units"/);
  assert.match(csv,/"tariffRevenue",24,"USD"/);
  assert.match(csv,/"deadweightLoss",8,"USD"/);
  for (const tariff of [-1,0.1,11])
    assert.throws(()=>parseSimulation(JSON.stringify({...data,trade:{...open.trade,tariff}})));
});

test("quota settings and outcomes survive simulation and CSV export", () => {
  const trade = {open:true,worldPrice:15,tariff:2,quotaEnabled:true,quota:8};
  const data = snapshot({...sim,trade},all);
  assert.deepEqual(parseSimulation(JSON.stringify(data)).trade,trade);
  const csv = strFromU8(unzipSync(archive(data))["marketlab-metrics.csv"]);
  assert.match(csv,/"quotaRent",8,"USD"/);
  assert.match(csv,/"quota",8,"Units"/);
  assert.match(csv,/"quotaBinding",true,""/);
  for (const patch of [{quota:-1},{quota:261},{quota:1.5},{quotaEnabled:1}])
    assert.throws(()=>parseSimulation(JSON.stringify({...data,trade:{...trade,...patch}})));
});
