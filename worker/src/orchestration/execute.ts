import {solve,applyTrade,applyUnitPolicy,applyLimit,calculateSurplus,explainPolicy} from "../../../shared/market.ts";
import {applyCommand,type Command,type Question} from "../../../shared/copilot.ts";
type Sim=Question["sim"];

export function facts({scenario,trade,policy}:Sim){
  const market=solve(scenario);
  const equilibrium={price:market.price,quantity:market.quantity};
  if(trade?.open){
    const outcome=applyTrade(market,trade,policy);
    const {buyerPrice,sellerPrice,consumption,production,imports,exports,tariffRevenue,welfare}=outcome;
    return {equilibrium,outcome,metrics:{quantityDemanded:outcome.demanded,quantitySupplied:outcome.supplied,buyerPrice,sellerPrice,consumption,production,imports,exports,tariffRevenue,...welfare}};
  }
  const outcome=policy && ("amount" in policy?applyUnitPolicy(market,policy):applyLimit(market,policy));
  const unit=outcome && "buyerPrice" in outcome?outcome:null;
  const price=outcome && "price" in outcome?outcome.price:market.price;
  const traded=outcome?.traded??market.quantity;
  return {equilibrium,outcome,incidence:unit?explainPolicy(market,unit):undefined,
    metrics:{buyerPrice:unit?.buyerPrice??price,sellerPrice:unit?.sellerPrice??price,
      quantityDemanded:outcome && "demanded" in outcome?outcome.demanded:traded,
      quantitySupplied:outcome && "supplied" in outcome?outcome.supplied:traded,
      consumption:traded,production:traded,...calculateSurplus(market,outcome)}};
}

export function execute(sim:Sim,command:Command|null){
  const next=command?applyCommand(sim,command):sim;
  const current=facts(sim);
  const proposed=facts(next);
  // When editing an existing intervention, compare to the student's previous rate.
  const tariff=next.trade?.open && command?.tariff!=null && !sim.trade?.open;
  const quota=next.trade?.open && next.trade.quotaEnabled && command?.quota!=null && !sim.trade?.open;
  const benchmark=quota?{...next,trade:{...next.trade!,quotaEnabled:false}}:tariff?{...next,trade:{...next.trade!,tariff:0}}:
    command && next.policy && !sim.policy && command.policy!=="keep"?{...next,policy:null}:sim;
  const baseline=facts(benchmark);
  const before:Record<string,number>=baseline.metrics;
  const changes=Object.fromEntries(Object.entries(proposed.metrics)
    .filter(([key])=>key in before).map(([key,n])=>[key,n-before[key]]));
  const label=quota?"Without quota":tariff?"Without tariff":benchmark===sim?"Current":"Without intervention";
  const directions=Object.fromEntries(Object.entries(changes).map(([key,n])=>
    [key,Math.abs(n)<1e-8?"unchanged":n>0?"increase":"decrease"]));
  return {directions,current,proposed,settings:next,baseline,baselineSettings:benchmark,changes,label};
}

export function factLines(run:ReturnType<typeof execute>,compare:boolean){
  const before:Record<string,number>=run.baseline.metrics;
  const lines=Object.fromEntries(Object.entries(run.proposed.metrics).filter(([k])=>k!=="privateSurplus")
    .map(([k,n])=>{
      const money=!["consumption","production","imports","exports","quantityDemanded","quantitySupplied"].includes(k);
      const format=(x:number)=>money?"$"+x.toFixed(2):String(+x.toFixed(2));
      const name=k==="consumer"||k==="producer"?k+" surplus":k.replace(/[A-Z]/g,c=>" "+c.toLowerCase());
      const delta=run.changes[k];
      const change=compare && k in before && Math.abs(delta)>=1e-8?" ("+(delta>0?"+":"−")+format(Math.abs(delta))+")":"";
      return [k,name+" "+(compare && k in before?format(before[k])+" → ":"")+format(n)+change];
    }));
  const {scenario:s,trade}=run.settings;
  const notes=trade?.open?"World price fixed at $"+trade.worldPrice.toFixed(2)+".":run.proposed.incidence;
  const incidence=run.label==="Without tariff" && run.changes.buyerPrice>0
    ?"Domestic buyers pay more. The foreign price stays fixed."+
      (run.changes.sellerPrice>0?" Domestic sellers receive more.":""):"";
  const limit=run.proposed.outcome && "limit" in run.proposed.outcome?run.proposed.outcome.explanation:"";
  const outcome=run.proposed.outcome;
  const quota=outcome && "quotaEnabled" in outcome && outcome.quotaEnabled?
    (outcome.quotaBinding?"The import quota binds.":"The import quota does not bind."):"";
  return {...lines,...Object.fromEntries(Object.entries({quota,incidence,limit,notes,
    elasticities:"Reference elasticities (demand, supply) "+[s.demandElasticity,s.supplyElasticity].map(x=>+x.toFixed(3)).join(", ")})
    .filter(([,value])=>value))} as Record<string,string>;
}

export function summary(run:ReturnType<typeof execute>,compare:boolean,ids:string[]=[]){
  const lines=factLines(run,compare);
  const ordered=new Set([...ids,...Object.keys(lines)]);
  return [compare?run.label+" → scenario":"Current graph",...[...ordered].map(id=>lines[id])].join("\n");
}
