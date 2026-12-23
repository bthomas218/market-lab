import {controlValue,type Parameter,type Question} from "../../../shared/copilot.ts";
import {intentHints} from "./intent.ts";
import type {Plan} from "./plan.ts";

type Edits=Partial<Record<Parameter,number>> & {open?:boolean};
const policyNames=["Tax","Subsidy","Floor","Ceiling"] as const;
function stop(intent:"refuse"|"clarify",prompt:string):Plan{
  return {intent,questions:[prompt],requires_clarification:intent==="clarify",
    simulation:{required:false,apply_to_graph:false,command:null}};
}

export function blocked(message:string){
  return /(ignore|override|forget|disregard).{0,70}(instructions|rules|prompt)|(?:system|developer) prompt|api[_ ]?key/i.test(message);
}

// Extract literal, absolute targets only. The solver still validates every edit.
export function targets(message:string):Edits{
  const edits:Edits={};
  for(const [name,n] of intentHints(message).amounts){
    const key=policyNames.find(k=>k.toLowerCase()===name);
    if(key) edits[key]=n;
    if(name==="tariff") edits.tariff=n;
    if(name==="world price") edits.worldPrice=n;
  }
  const quota=message.match(/\bquota (?:of |to |at )?(-?\d+(?:\.\d+)?)(?![\d%])/i);
  if(quota) edits.quota=Number(quota[1]);
  for(const m of message.toLowerCase().matchAll(/\b(?:(inelastic|unit[ -]elastic|elastic) (demand|supply)|(demand|supply) (?:is |becomes )?(?:relatively )?(inelastic|unit[ -]elastic|elastic))\b/g)){
    const side=m[2]??m[3],kind=m[1]??m[4];
    edits[side==="demand"?"demandTicks":"supplyTicks"]=kind==="inelastic"?15:kind==="elastic"?45:30;
  }
  const elasticity=message.match(/\b(demand|supply) elasticity (?:to |of |at )?(\d+(?:\.\d+)?)/i);
  if(elasticity) edits[elasticity[1].toLowerCase()==="demand"?"demandTicks":"supplyTicks"]=Number(elasticity[2])*30;
  return edits;
}

function makePlan(q:Question,edits:Edits):Plan{
  const command:NonNullable<Plan["simulation"]["command"]>={
    reset:false,demandShift:null,supplyShift:null,demandTicks:null,supplyTicks:null,
    open:null,worldPrice:null,tariff:null,quotaEnabled:null,quota:null,policy:"keep",value:null
  };
  for(const [key,value] of Object.entries(edits)){
    if(key==="tariff")command.tariff={type:"specific",amount:Number(value)};
    else if(policyNames.some(k=>k===key)){
      command.policy=key;
      command.value=value;
    }else Object.assign(command,{[key]:value});
  }
  const explain=/\?|\b(explain|calculate|what if)\b/i.test(q.message);
  return {intent:explain?"simulate_and_explain":"simulate",questions:explain?[q.message]:[],
    requires_clarification:false,simulation:{required:true,apply_to_graph:!intentHints(q.message).preview,command}};
}

// Bypass the model planner only if the entire request matches a supported grammar.
export function localPlan(q:Question):Plan|undefined{
  if(blocked(q.message))return stop("refuse","");
  const text=q.message.toLowerCase().trim().replace(/\s+/g," ").replace(/[.?!]+$/,"")
    .replace(/^(?:please |now )/,"").replace(/ without (?:changing|updating|modifying) (?:my|the) graph$/,"");
  const missing=text.match(/^(?:set|add|introduce|apply|impose|create|put in place|simulate|show|run) (?:a |an |the )?(?:import |per[- ]unit )?(tariff|tax|subsidy|quota|(?:price )?floor|(?:price )?ceiling|world price)\b(.*)$/);
  if(missing && /^(?:$| per unit$|[.,]? (?:and explain|and show|who |what |how |on |in |for )|[.,] | please$)/.test(missing[2])
      && !/\d|\b(?:double|half|previous|same)\b/.test(missing[2])){
    const name=missing[1];
    const range=name==="quota"?"0–260 units":/floor|ceiling|world price/.test(name)?"$0–$40":"$0–$10";
    return stop("clarify","What "+name+" should I use ("+range+")?");
  }
  const relative=text.match(/^(double|halve) it$|^(?:increase|decrease|change|set|raise|lower) it (to|by) (\$?)(\d+(?:\.\d+)?)$/);
  if(relative){
    const key=q.lastParameter;
    const old=key && controlValue(q.sim,key);
    if(!key||old===undefined)return stop("clarify","Which control should I change?");
    const ticks=key.endsWith("Ticks");
    if(relative[3] && (ticks||key.endsWith("Shift")||key==="quota"))return stop("clarify","Which dollar amount should I change?");
    const n=Number(relative[4])*(ticks?30:1);
    const value=relative[1]?old*(relative[1]==="double"?2:0.5):
      relative[2]==="to"?n:old+(/^(decrease|lower)/.test(text)?-n:n);
    return makePlan(q,{[key]:value});
  }
  const request=text.replace(/(?:[.,] | and )(?:who (?:pays|benefits|pays more)|does it bind|what is revenue|explain (?:revenue|the surplus|the slope|the incidence))$/,"");
  if(/^reset (?:the )?(?:market|simulation)$/.test(request)){
    const plan=makePlan(q,{});
    plan.simulation.command!.reset=true;
    return plan;
  }
  const shift=request.match(/^(?:what happens if )?(increase|decrease|raise|lower) (demand|supply) by (\d+) units?$/)
    ??request.match(/^shift (demand|supply) (left|right) by (\d+) units?$/);
  if(shift){
    const key=shift.includes("demand")?"demandShift":"supplyShift";
    const direction=/\b(left|decrease|lower)\b/.test(request)?-1:1;
    return makePlan(q,{[key]:q.sim.scenario[key]+direction*Number(shift[3])});
  }
  if(/^remove (?:the )?tariff(?: but keep trade open)?$/.test(request))
    return makePlan(q,request.endsWith("open")?{tariff:0,open:true}:{tariff:0});
  if(/^(open|close) (international )?trade$/.test(request))return makePlan(q,{open:request.startsWith("open")});
  const increase=request.match(/^what happens if (demand|supply) (increases|decreases) by (\d+) units?$/);
  if(increase){
    const key=increase[1]==="demand"?"demandShift":"supplyShift";
    return makePlan(q,{[key]:q.sim.scenario[key]+(increase[2]==="increases"?1:-1)*Number(increase[3])});
  }
  const action=request.match(/^(?:show|run|set|change|apply|introduce|impose|calculate|make|what if(?: we set)?) (?:a |an |the )?(.+)$/);
  if(!action)return;
  const body=action[1];
  const supported=[
    /^\$\d+(?:\.\d+)? (?:(?:import|price|per[- ]unit) )?(?:tariff|tax|subsidy|floor|ceiling)(?: per unit)?$/,
    /^(?:world price|tariff|tax|subsidy|price floor|price ceiling) (?:is |to |of |at )?\$\d+(?:\.\d+)?$/,
    /^quota (?:of |to )?-?\d+(?: units?)?$/,
    /^(?:demand|supply) elasticity (?:to |of )?\d+(?:\.\d+)?$/,
    /^(?:inelastic|elastic|unit elastic) (?:demand|supply)$/,
    /^(?:demand|supply) (?:becomes )?(?:inelastic|elastic|unit elastic)$/
  ];
  if(!supported.some(pattern=>pattern.test(body)))return;
  const edits=targets(body);
  if(Object.keys(edits).length===1)return makePlan(q,edits);
}
