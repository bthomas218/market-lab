import {parseSimulation, type Simulation} from "./simulation.ts";
import {defaults, tradeDefaults} from "./market.ts";

export type Line = {role:"user"|"assistant"; content:string};
export const adjustable = ["tariff","worldPrice","quota","Tax","Subsidy","Floor","Ceiling",
  "demandShift","supplyShift","demandTicks","supplyTicks"] as const;
export type Parameter = typeof adjustable[number];

export function controlValue(sim:Simulation,key:Parameter){
  switch(key){
    case "tariff":case "worldPrice":case "quota": return sim.trade?.[key];
    case "demandShift":case "supplyShift": return sim.scenario[key];
    case "demandTicks":return Math.round(sim.scenario.demandElasticity*30);
    case "supplyTicks":return Math.round(sim.scenario.supplyElasticity*30);
    default:return sim.policy?.kind===key?("price" in sim.policy?sim.policy.price:sim.policy.amount):undefined;
  }
}
export function lastParameter(before:Simulation,after:Simulation){
  const changed=adjustable.filter(k=>controlValue(after,k)!==undefined && controlValue(before,k)!==controlValue(after,k));
  return changed.length===1?changed[0]:undefined;
}
export type Question = {lastParameter?:Parameter; message:string; history:Line[]; sim:Simulation};
export type Reply = {type:"answer"|"clarification"|"refusal"; text:string} |
  {type:"simulation"; text:string; command:Command};

export function exact(value:unknown, keys:string[]) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
    Object.keys(value).length !== keys.length || keys.some(k=>!Object.hasOwn(value,k)))
    throw Error("Unexpected fields");
}

export function snapshot(sim:Simulation) {
  exact(sim,["scenario","policy","trade","display"]);
  const clean=parseSimulation(JSON.stringify({...sim,application:"MarketLab",schemaVersion:1}));
  for (const key of ["scenario","trade","display","policy"] as const)
    if(clean[key]) exact(sim[key],Object.keys(clean[key]));
  exact(sim.display.view,Object.keys(clean.display.view));
  if(!clean.trade || clean.trade.quota===undefined) throw Error("Incomplete trade");
  return clean;
}

export const fields = {
  reset:{type:"boolean"},
  demandShift:{type:["integer","null"]}, supplyShift:{type:["integer","null"]},
  demandTicks:{type:["integer","null"]}, supplyTicks:{type:["integer","null"]},
  open:{type:["boolean","null"]}, worldPrice:{type:["number","null"]},
  tariff:{type:["number","null"]},quotaEnabled:{type:["boolean","null"]},quota:{type:["integer","null"]},
  policy:{type:"string",enum:["keep","none","Tax","Subsidy","Floor","Ceiling"]},
  value:{type:["number","null"]}
};
export type Command = Record<keyof typeof fields,unknown>;
export function applyCommand(sim:Simulation,c:Command):Simulation {
  exact(c,Object.keys(fields));
  if(typeof c.reset!=="boolean" || typeof c.policy!=="string" || !fields.policy.enum.includes(c.policy))
    throw Error("Invalid command");
  const scenario={...c.reset?defaults:sim.scenario};
  const trade={...tradeDefaults,...c.reset?{}:sim.trade};
  for(const side of ["demand","supply"] as const){
    const ticks=c[`${side}Ticks`];
    if(ticks!==null){
      if(typeof ticks!=="number" || !Number.isInteger(ticks)) throw Error("Invalid ticks");
      scenario[`${side}Elasticity`]=ticks/30;
    }
    const shift=c[`${side}Shift`];
    if(shift!==null) scenario[`${side}Shift`]=shift as number;
  }
  for(const key of Object.keys(trade) as (keyof typeof trade)[])
    if(c[key]!==null) Object.assign(trade,{[key]:c[key]});
  const kind=c.policy;
  if(["keep","none"].includes(kind)!==(c.value===null)) throw Error("Invalid policy value");
  const policy=kind==="keep"?(c.reset?null:sim.policy):kind==="none"?null:
    kind==="Tax"||kind==="Subsidy"?{kind,amount:c.value}:{kind,price:c.value};
  return snapshot({scenario,trade,policy,display:sim.display} as Simulation);
}
