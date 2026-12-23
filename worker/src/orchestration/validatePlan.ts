import {exact,fields,type Command} from "../../../shared/copilot.ts";
import {intents,type Plan} from "./plan.ts";
import {targets} from "./extract.ts";
import {intentHints} from "./intent.ts";

export function validatePlan(raw:unknown,message:string,corrected=false){
  const p=raw as Plan;
  exact(p,["intent","simulation","questions","requires_clarification"]);
  exact(p.simulation,["required","apply_to_graph","command"]);
  const {required,apply_to_graph,command:c}=p.simulation;
  const hints=intentHints(message);
  if(!intents.includes(p.intent)||p.requires_clarification!==(p.intent==="clarify")||
     !Array.isArray(p.questions)||p.questions.some(x=>typeof x!=="string"||x.length>500)||
     required!==["simulate","simulate_and_explain"].includes(p.intent)||typeof apply_to_graph!=="boolean")
    throw Error("Invalid intent or flags");
  if(!required){
    if(c!==null||apply_to_graph) throw Error("Unexpected mutation");
    if(hints.explicit && p.intent!=="refuse" && !(corrected && p.intent==="clarify")) throw Error("Missing requested simulation");
    // A request to leave the graph untouched is a permission, not a graph question.
    if(p.intent==="answer_economics"||p.intent==="explain_graph"){
      const subject=message.replace(/without (?:changing|updating|modifying) (?:my|the) graph/gi,"");
      if(/\b(?:this|my|current|the) (?:market|graph|simulation|scenario|equilibrium)\b/i.test(subject))
        return {plan:{...p,intent:"explain_graph" as const},command:null};
      if(hints.preview && !/graph|simulation|current/i.test(subject))
        return {plan:{...p,intent:"answer_economics" as const},command:null};
    }
    return {plan:p,command:null};
  }
  if(hints.readOnly||!c||apply_to_graph && hints.preview || !apply_to_graph && hints.explicit && !hints.preview)
    throw Error("Check graph permission");
  if(p.intent==="simulate_and_explain" && !p.questions.length) throw Error("Extract the questions");
  exact(c,Object.keys(fields));
  if(c.open!==null && typeof c.open!=="boolean" || c.quotaEnabled!==null && typeof c.quotaEnabled!=="boolean")
    throw Error("Invalid trade flags");
  if(c.tariff!==null){
    exact(c.tariff,["type","amount"]);
    if(c.tariff.type!=="specific"||typeof c.tariff.amount!=="number") throw Error("Invalid tariff");
  }
  const command:Command={...c,tariff:c.tariff?.amount??null};
  const requested=targets(message);
  for(const key of ["demandTicks","supplyTicks","quota"] as const){
    const expected=requested[key];
    if(expected===undefined)continue;
    if(command[key]!==null && command[key]!==expected)throw Error("Check requested "+key);
    command[key]=expected;
  }
  if(command.quota!==null){
    if(command.quotaEnabled===false)throw Error("Inconsistent quota");
    command.quotaEnabled=true;
  }
  if((c.tariff && !/\b(remove|eliminate|abolish)\b/i.test(message)) || c.tariff?.amount || command.quotaEnabled || c.worldPrice!==null){
    if(c.open===false) throw Error("Conflicting trade settings");
    command.open=true;
  }
  for(const [name,amount] of hints.amounts){
    const proposed=name==="tariff"?command.tariff:name==="world price"?c.worldPrice:
      String(c.policy).toLowerCase()===name?c.value:null;
    if(proposed!==amount) throw Error("Check requested monetary amounts");
  }
  if(!c.reset && Object.entries(command).every(([k,v])=>k==="reset"||v===null||v==="keep"))
    throw Error("Missing command");
  const normalized={...command,tariff:c.tariff};
  return {plan:{...p,simulation:{...p.simulation,command:normalized}},command};
}
