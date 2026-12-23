import {exact} from "../../../shared/copilot.ts";
import {summary,type execute} from "./execute.ts";
import type {Plan} from "./plan.ts";

export function explain(raw:unknown,p:Plan,run:ReturnType<typeof execute>){
  exact(raw,["text"]);
  const text=(raw as {text:string}).text;
  const theory=p.intent==="answer_economics";
  const computed=theory?"":summary(run,p.simulation.required);
  const unsupportedClaim=/foreign exporters? (?:can |may |could )?(?:lower|reduce|absorb)|world price (?:falls|drops|decreases|rises)/i.test(text);
  const unsafe=typeof text!=="string"||!text.trim()||text.length>2800||
    (/\d/.test(text) && (!theory || /marketlab|graph|simulation/i.test(text)))||
    /\b(applied|executed|updated|ran the simulation|simulation (?:ran|completed|succeeded)|i (?:have )?(?:set|changed|ran|adjusted|simulated)|would you like me to|i can run)\b/i.test(text) || (unsupportedClaim && (!theory || /marketlab|graph|simulation/i.test(text)));
  if(unsafe) return {fallback:true,text:computed||"I couldn't verify that explanation. Please rephrase your question."};
  return {fallback:false,text:[text,computed].filter(Boolean).join("\n\n")};
}
