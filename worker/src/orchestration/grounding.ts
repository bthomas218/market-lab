import {facts,type execute} from "./execute.ts";
type Run=ReturnType<typeof execute>;

// Names used in explanations map to solver metrics, never to an untyped pool of numbers.
const labels:Record<string,string>={
  "prevents trade below":"floor","market price":"marketPrice","buyer price":"buyerPrice","buyers pay":"buyerPrice","seller price":"sellerPrice",
  "sellers receive":"sellerPrice","received by sellers":"sellerPrice","consumer surplus":"consumer","producer surplus":"producer",
  "quantity traded":"quantityTraded","quantity supplied":"quantitySupplied","quantity demanded":"quantityDemanded",
  "production":"production","consumption":"consumption","imports":"imports","exports":"exports",
  "tariff revenue":"tariffRevenue","deadweight loss":"deadweightLoss","total surplus":"totalSurplus",
  "world price":"worldPrice","domestic price":"domesticPrice","price floor":"floor","floor":"floor",
  "price ceiling":"ceiling","ceiling":"ceiling","tariff":"tariff","tax":"tax","subsidy":"subsidy","quota":"quota"
};
const names=Object.keys(labels).sort((a,b)=>b.length-a.length).join("|");

export function verifiedFacts(run:Run){
  const {policy,trade}=run.settings;
  const values:Record<string,number>={...run.proposed.metrics};
  if(values.buyerPrice===values.sellerPrice)values.marketPrice=values.buyerPrice;
  if(!trade?.open)values.quantityTraded=values.production;
  if(policy)values[policy.kind.toLowerCase()]="price" in policy?policy.price:policy.amount;
  if(trade?.open){
    values.worldPrice=trade.worldPrice;
    values.tariff=trade.tariff;
    values.domesticPrice=values.sellerPrice;
    if(trade.quotaEnabled && trade.quota!==undefined)values.quota=trade.quota;
  }
  return values;
}

const prefix=new RegExp(String.raw`\b(${names})(?: (?:also )?(?:is|of|at|becomes|equals|rises to|falls to|increases to|decreases to|to|set at))?[: ]+$`,"i");
const suffix=new RegExp(String.raw`^\s+(?:(?:import|per[- ]unit) )?(${names})\b`,"i");
const amount=/[-+]?\$?-?\d+(?:,\d{3})*(?:\.\d+)?%?/g;
const quantities=new Set(["quantityTraded","consumption","production","quantitySupplied","quantityDemanded","imports","exports","quota"]);
function numbersMatch(text:string,values:Record<string,number>){
  for(const m of text.matchAll(amount)){
    const left=text.slice(0,m.index);
    const right=text.slice(m.index+m[0].length);
    const label=left.match(prefix)?.[1]??right.match(suffix)?.[1];
    if(!label || m[0].endsWith("%") || /^\s*%/.test(right))return false;
    const key=labels[label.toLowerCase()];
    if(quantities.has(key)&&m[0].includes("$"))return false;
    const actual=Number(m[0].replace(/[$,]/g,""));
    if(!Number.isFinite(values[key]) || (actual!==Number(values[key].toFixed(2)) && actual!==values[key]))return false;
  }
  return true;
}

function difference(after:Run["proposed"],before:Run["baseline"],key:string){
  const a:Record<string,number>=after.metrics,b:Record<string,number>=before.metrics;
  return a[key]-(b[key]??0);
}

const direction=new RegExp(String.raw`\b(${names}) (?:also |now |actually )?(rises?|increases?|grows?|goes up|falls?|decreases?|drops?|declines?|goes down|stays unchanged|remains unchanged)\b`,"gi");
export function groundingIssue(text:string,run:Run,compare:boolean,legacy=false){
  if(legacy && !numbersMatch(text,verifiedFacts(run)))return "unverified number";
  if(/foreign exporters? (?:can |may |could )?(?:lower|reduce|absorb)|(?:tariff|quota) (?:raises?|lowers?|changes?|reduces?) the world price|world price (?:falls|rises|changes) (?:because of|due to|in response to) (?:the )?(?:tariff|quota)/i.test(text))
    return "foreign price response";
  const outcome=run.proposed.outcome;
  const tariffClaims=text.split(/[.!?;\n]/).filter(sentence=>/\btariffs?\b/i.test(sentence));
  const domesticWedge=/\bwedge between (?:what (?:domestic )?buyers pay and (?:what )?(?:domestic )?sellers receive|(?:the )?(?:domestic )?buyer price and (?:the )?(?:domestic )?seller price)/i;
  if(tariffClaims.some(sentence=>domesticWedge.test(
    sentence.replace(/\b(?:no |(?:never|not) (?:create |creating )?(?:a )?)wedge\b/gi,""))))
    return "incorrect tariff wedge";
  const incidence=text.replace(/\b(?:not|never) (?:equally|evenly|in equal shares)\b/gi,"");
  if(run.settings.trade?.open && run.settings.trade.tariff &&
    /(?:split|share|bear|burden|incidence|pay|borne|divided)[^.]*?\b(?:equally|evenly|equal shares)\b|\bequal (?:tariff )?(?:incidence|burden|split)/i.test(incidence))
    return "incorrect tariff incidence";
  if(outcome && "limit" in outcome && (outcome.binding?
    /(?:floor|ceiling) (?:does not bind|is non-?binding)/i.test(text):/(?:floor|ceiling) (?:binds|is binding)/i.test(text)))return "incorrect limit status";
  if(outcome && "quotaEnabled" in outcome && outcome.quotaEnabled){
    // A general condition does not assert the status of the current quota.
    const claims=text.replace(/\ba quota (?:would bind|binds|is binding) (?:only )?(?:if|when)\b/gi,"");
    const binds=/\bquota (?:would bind|binds|is binding|is below|becomes binding)\b/i.test(claims);
    const slack=/\bquota (?:would not bind|does not bind|is not binding|is non-?binding)\b/i.test(text);
    if(outcome.quotaBinding?slack:binds)return "incorrect quota status";
  }
  for(const match of text.matchAll(direction)){
    const key=labels[match[1].toLowerCase()];
    const metric=key==="domesticPrice"||key==="marketPrice"?"sellerPrice":
      key==="quantityTraded"?"production":key;
    // A later sentence can switch benchmarks without changing an earlier claim.
    const start=text.lastIndexOf("\n\n",match.index);
    const paragraph=text.slice(start<0?0:start+2,match.index)+text.slice(match.index).split(/[.!?\n]/)[0];
    let delta=run.changes[metric];
    const trade=run.settings.trade;
    if(key==="worldPrice"){
      delta=(trade?.worldPrice??0)-(run.baselineSettings.trade?.worldPrice??0);
    }else if(!compare)continue;
    else if(trade?.open && /(?:relative to|compared (?:with|to)) (?:the )?(?:no-tariff|free.trade) (?:baseline|outcome)/i.test(paragraph)){
      const free=facts({...run.settings,trade:{...trade,tariff:0,quotaEnabled:false}});
      delta=difference(run.proposed,free,metric);
    }else if(trade?.open && /(?:relative to|compared (?:with|to)) (?:the )?(?:no.trade|closed.market) baseline/i.test(paragraph)){
      delta=difference(run.proposed,facts({...run.settings,trade:{...trade,open:false}}),metric);
    }
    if(delta===undefined)continue;
    const expected=Math.abs(delta)<1e-8?0:Math.sign(delta);
    const stated=/unchanged/i.test(match[2])?0:/^(rise|increase|grow|goes up)/i.test(match[2])?1:-1;
    if(stated!==expected)return "contradictory direction for "+key;
  }
  if(/(?:more inelastic|less elastic) side (?:bears|receives) less/i.test(text))return "reversed incidence";
}
