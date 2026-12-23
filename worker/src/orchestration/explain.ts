import {exact} from "../../../shared/copilot.ts";
import {summary,type execute} from "./execute.ts";
import {groundingIssue} from "./grounding.ts";
import type {Plan} from "./plan.ts";

const success=/\b(?:i|we)(?: have|'ve|’ve)? (?:applied|updated|set|changed|ran|adjusted|simulated|executed)\b|\b(?:graph|simulation|controls?|policy|tariff|tax|subsidy) (?:has been |was |is now |successfully |is )+(?:applied|changed|updated|executed)\b|\bsimulation (?:ran|completed|succeeded)|would you like me to run|i can run/i;

export function explain(raw:unknown,p:Plan,run:ReturnType<typeof execute>){
  exact(raw,["text"]);
  const text=(raw as {text:string}).text;
  const theory=p.intent==="answer_economics";
  const computed=theory?"":summary(run,p.simulation.required);
  const issue=typeof text!=="string"||!text.trim()||text.length>2800?"invalid explanation":
    success.test(text)?"unconfirmed execution":
    !theory || /marketlab|graph|simulation/i.test(text)?groundingIssue(text,run,p.simulation.required):undefined;
  if(issue)return {fallback:true,issue,text:computed||"I couldn't verify that explanation. Please rephrase your question."};
  return {fallback:false,text:[text,computed].filter(Boolean).join("\n\n")};
}
