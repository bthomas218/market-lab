import {factLines,summary,type execute} from "./execute.ts";
import {groundingIssue} from "./grounding.ts";
import type {Plan} from "./plan.ts";

const success=/\b(?:i|we)(?: have|'ve|’ve)? (?:applied|updated|set|changed|ran|adjusted|simulated|executed)\b|\b(?:graph|simulation|controls?|policy|tariff|tax|subsidy) (?:has been |was |is now |successfully |is )+(?:applied|changed|updated|executed)\b|\bsimulation (?:ran|completed|succeeded)|would you like me to run|i can run/i;

export function explain(raw:unknown,p:Plan,run:ReturnType<typeof execute>,legacy=false){
  const theory=p.intent==="answer_economics";
  const compare=p.simulation.required;
  const facts=factLines(run,compare);
  const {text,factIds}= (raw??{}) as {text:string;factIds:string[]};
  const valid=legacy || (Array.isArray(factIds) && factIds.every(id=>typeof id==="string" && Object.hasOwn(facts,id))
    && (!theory || !factIds.length) && Object.keys(raw as object).every(k=>k==="text"||k==="factIds"));
  const issue=!valid?"invalid fact reference":
    typeof text!=="string"||!text.trim()||text.length>2800?"invalid explanation":
    success.test(text)?"unconfirmed execution":
    !legacy && /\d|[$%]/.test(text)?"unverified number":
    !theory || /marketlab|graph|simulation|tariff/i.test(text)?groundingIssue(text,run,compare,legacy):undefined;
  const computed=theory?"":summary(run,compare,issue||legacy?[]:factIds);
  if(issue)return {fallback:true,issue,text:computed||"I couldn't verify that explanation. Please rephrase your question."};
  return {fallback:false,text:[text,computed].filter(Boolean).join("\n\n")};
}
