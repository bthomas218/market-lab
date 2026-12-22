import {archive, categories, csv, snapshot, unit, type Category} from "./export.ts";
import {simulateWorld} from "./world.ts";
import {metadata, type WorldSimulation} from "./worldSimulation.ts";

export const worldCategories = {...categories, comparison:"Baseline comparison",
  sources:"Data sources", assumptions:"Modeling assumptions"};
export type WorldCategory = keyof typeof worldCategories;

export function worldSnapshot(state:WorldSimulation, selected:WorldCategory[]) {
  const {scenario,policy,trade,display,row,anchor}=state;
  const data=snapshot({scenario,policy,trade,display},selected.filter((k):k is Category=>k in categories),anchor);
  const comparison=simulateWorld(state).rows.map(([metric,baseline,simulated])=>({
    metric,baseline,simulated,change:simulated-baseline,
    unit:metric.endsWith("price") ? "USD/"+row.unit :
      /Quantity|Consumption|Production|Imports|Exports|Shortage|Unsold/.test(metric)
        ? "million "+row.unit+"s" : "million USD",
  }));
  return {...data,schemaVersion:2 as const,...metadata(state),
    results:{...data.results,...(selected.includes("comparison") && {comparison})}};
}

function table(rows:object[]) {
  return csv([Object.keys(rows[0]),...rows.map(row=>Object.values(row))]);
}

export function worldArchive(state:WorldSimulation, selected:WorldCategory[]) {
  const data=worldSnapshot(state,selected);
  const {comparison,...results}=data.results;
  const files:Record<string,Uint8Array>={};
  if(comparison) files["marketlab-comparison.csv"]=table(comparison);
  if(selected.includes("sources")) files["marketlab-sources.csv"]=table(data.data_sources);
  if(selected.includes("assumptions")) files["marketlab-assumptions.csv"]=csv([
    ["Group","Field","Value"],
    ...(["baseline","modeling_assumptions","simulation_parameters","trade"] as const)
      .flatMap(group=>Object.entries(data[group]!).map(([key,value])=>[group,key,value])),
  ]);
  const quantity="million "+state.row.unit+"s";
  return archive({...data,results},files,key=>{
    if(/consumer|producer|Surplus|deadweightLoss|revenue|Revenue|government|expenditure|quotaRent/.test(key)) return "million USD";
    if(key==="currency") return "";
    const u=unit(key);
    return u==="Units" ? quantity : u==="Units/USD" ? quantity+"/(USD/"+state.row.unit+")" :
      u==="USD" ? "USD/"+state.row.unit : u;
  });
}
