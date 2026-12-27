import { lookup, markets, years } from "./observations.ts";
import { levels, type Simulation } from "./simulation.ts";
import { startWorld, simulateWorld } from "./world.ts";

export type WorldSimulation = ReturnType<typeof startWorld> & Pick<Simulation, "display"> & {horizon?: "short_run" | "unspecified"};

export function metadata({row, scenario:s, policy, trade, horizon}: WorldSimulation) {
  const preset = lookup(row.market,row.year)!;
  const custom = row.demand !== preset.demand || row.supply !== preset.supply;
  const energy = row.unit !== "bushel";
  return {
    mode: "real_world" as const,
    market: row.market.toLowerCase().replaceAll(" ", "_"),
    country: row.country,
    data_sources: (["price","quantity"] as const).map(metric => ({
      provider: energy ? "EIA" : "USDA", url: row[`${metric}Url`],
      observation_year: row.year, data_type: "bundled", metric,
    })),
    baseline: {price:row.price, quantity:row.quantity, currency:"USD",
      price_unit:row.unit, quantity_unit:`million_${row.unit}s`},
    modeling_assumptions: {
      demand_elasticity:row.demand, supply_elasticity:row.supply,
      elasticity_source:custom ? "user_assumed" : "bundled",
      ...(!custom && {research_url:row.study, note:row.note}),
      curve_type:"linear", market_structure:"perfect_competition",
      market_type:trade.open ? "open" : "closed",
      time_horizon:custom ? horizon ?? "unspecified" : energy ? "short_run" : "unspecified", calibration_method:"elasticity_based",
    },
    simulation_parameters: {
      supply_shift_percent:Math.round(s.supplyShift * 100 / row.quantity),
      demand_shift_percent:Math.round(s.demandShift * 100 / row.quantity),
      demand_elasticity:-s.demandElasticity, supply_elasticity:s.supplyElasticity,
      tax_per_unit:policy?.kind === "Tax" ? policy.amount : 0,
      subsidy_per_unit:policy?.kind === "Subsidy" ? policy.amount : 0,
      price_ceiling:policy?.kind === "Ceiling" ? policy.price : null,
      price_floor:policy?.kind === "Floor" ? policy.price : null,
    },
  };
}

function check(value:unknown, message:string): asserts value {
  if (!value) throw Error(message);
}
function matches(actual: unknown, expected: unknown): boolean {
  if (typeof expected === "number") return typeof actual === "number" &&
    Math.abs(actual-expected) <= 1e-10 * Math.max(1,Math.abs(expected));
  if (Array.isArray(expected)) return Array.isArray(actual) && expected.length === actual.length &&
    expected.every((v,i)=>matches(actual[i],v));
  if (expected && typeof expected === "object")
    return !!actual && typeof actual === "object" && Object.entries(expected).every(
      ([k,v])=>matches((actual as Record<string,unknown>)[k],v));
  return actual === expected;
}

export function parseWorld(text:string):WorldSimulation {
  let file;
  try { file=JSON.parse(text); } catch { throw Error("Choose a valid JSON file."); }
  check(file?.application==="MarketLab" && file.schemaVersion===2 && file.mode==="real_world" &&
    typeof file.exportedAt==="string" && Number.isFinite(Date.parse(file.exportedAt)) &&
    file.results && typeof file.results==="object" && !Array.isArray(file.results),
    "Choose a complete MarketLab v2 Real World Market export.");
  const market=markets.find(m=>m.toLowerCase().replaceAll(" ","_")===file.market);
  check(market,"Unknown bundled market.");
  const year=file.data_sources?.[0]?.observation_year;
  const preset=lookup(market,year,file.country);
  check(preset,`${market} data for ${year} is unavailable. Supported US years are ${years.join(", ")}.`);
  const a=file.modeling_assumptions;
  check(Number.isFinite(a?.demand_elasticity) && a.demand_elasticity<0 &&
    Number.isFinite(a.supply_elasticity) && a.supply_elasticity>0,"Invalid baseline elasticities.");
  const base=startWorld({...preset,demand:a.demand_elasticity,supply:a.supply_elasticity});
  const {scenario:s,trade:t,policy:p,display:d}=file;
  validateSettings(base,s,t,p);
  const v=d?.view;
  check(v && Number.isInteger(v.level) && levels[v.level] && [v.left,v.bottom].every(n=>Number.isFinite(n)&&n>=0) &&
    ["light","dark"].includes(d.theme) && typeof d.originalCurves==="boolean" &&
    typeof d.equilibriumGuides==="boolean","Invalid graph settings.");
  check(["short_run","unspecified"].includes(a.time_horizon),"Unknown modeling horizon.");
  const state:WorldSimulation={
    ...base,
    horizon:a.time_horizon,
    scenario:{demandShift:s.demandShift,supplyShift:s.supplyShift,
      demandElasticity:s.demandElasticity,supplyElasticity:s.supplyElasticity},
    trade:{open:t.open,worldPrice:t.worldPrice,tariff:t.tariff,quota:t.quota,quotaEnabled:t.quotaEnabled},
    policy:p===null ? null : "price" in p ? {kind:p.kind,price:p.price} : {kind:p.kind,amount:p.amount},
    display:{theme:d.theme,originalCurves:d.originalCurves,equilibriumGuides:d.equilibriumGuides,
      view:{level:v.level,left:v.left,bottom:v.bottom}},
  };
  for(const [key,value] of Object.entries(metadata(state)))
    check(matches(file[key],value),`Check ${key} against the bundled observation and simulation settings.`);
  check(simulateWorld(state).valid,"Simulation exceeds the model range.");
  return state;
}

export function validateSettings(base:ReturnType<typeof startWorld>,s:WorldSimulation["scenario"],t:WorldSimulation["trade"],p:WorldSimulation["policy"]) {
  const preset=base.row;
  const tick=(n:number,step:number,min:number,max:number)=>Number.isFinite(n) &&
    n/step >= min-1e-8 && n/step <= max+1e-8 && Math.abs(n/step-Math.round(n/step))<1e-8;
  const q=preset.quantity/100, price=preset.price/100;
  const max=Math.ceil(100*Math.max(2,-base.row.demand,base.row.supply));
  check(s && tick(s.demandShift,q,-30,30) && tick(s.supplyShift,q,-30,30) &&
    (s.demandElasticity===base.scenario.demandElasticity || tick(s.demandElasticity,.01,1,max)) &&
    (s.supplyElasticity===base.scenario.supplyElasticity || tick(s.supplyElasticity,.01,1,max)),
    "Check shifts and simulation elasticities.");
  check(t && typeof t.open==="boolean" && typeof t.quotaEnabled==="boolean" &&
    tick(t.worldPrice,price,0,200) && tick(t.tariff,price,0,100) && tick(t.quota!,q,0,200),
    "Invalid trade settings.");
  check(p===null || (p && (["Tax","Subsidy"].includes(p.kind)
    ? !("price" in p) && tick(p.amount,price,0,100)
    : ["Floor","Ceiling"].includes(p.kind) && !("amount" in p) && tick(p.price,price,0,200))),
    "Invalid intervention.");
}
