
import type {Question,Reply} from "../../../shared/copilot.ts";
import {localPlan,targets} from "./extract.ts";
import {model_assumptions} from "../../../shared/assumptions.ts";
import {client,type Usage} from "../services/openai.ts";
import {planner} from "../prompts/planner.ts";
import {explainer} from "../prompts/explainer.ts";
import {planSchema,object,type Plan} from "./plan.ts";
import {validatePlan} from "./validatePlan.ts";
import {execute,factLines} from "./execute.ts";
import {explain} from "./explain.ts";

export type Trace=Usage & {legacyReplay?:boolean;explanation?:unknown;local?:boolean;discarded?:unknown;groundingIssue?:string;validationErrors?:string[];plan?:Plan;corrected?:boolean;fallback?:boolean;run?:ReturnType<typeof execute>};
export async function tutor(q:Question,key:string,model:string,trace:Trace={calls:0,tokens:0}):Promise<Reply>{
  const ask=client(key,model,trace);
  const local=localPlan(q);
  trace.local=!!local;
  const context={...q,model_assumptions,requested_controls:targets(q.message)};
  let feedback="";
  for(let attempt=0;attempt<2;attempt++){
    const raw=local??await ask("plan",planner,{...context,feedback},planSchema);
    let validated,run;
    try{
      validated=validatePlan(raw,q.message,attempt===1);
      if(validated.plan.intent==="refuse" || validated.plan.intent==="clarify"){
        trace.plan=validated.plan;
        if(validated.plan.intent==="refuse") return {type:"refusal",text:"I can help with economics and the market graph."};
        const question=validated.plan.questions[0];
        return {type:"clarification",text:question?.endsWith("?") && !/applied|executed|updated/i.test(question)?question:"Which settings should I use within the slider ranges?"};
      }
      run=execute(q.sim,validated.command);
    }catch(e){
      feedback=e instanceof Error?e.message:"Invalid plan";
      (trace.validationErrors??=[]).push(feedback);
      if(local)break;
      if(attempt===0){
        trace.corrected=true;
        continue;
      }
      break;
    }
    const {plan,command}=validated;
    trace.plan=plan;
    trace.run=run;
    const theory=plan.intent==="answer_economics";
    const availableFacts=theory?{}:factLines(run,plan.simulation.required);
    const factIds=theory
      ?{type:"array",items:{type:"string"},maxItems:0}
      :{type:"array",items:{type:"string",enum:Object.keys(availableFacts)}};
    const response=await ask("explanation",explainer,{...context,plan,...run,availableFacts},
      object({text:{type:"string"},factIds}));
    trace.explanation=response;
    const {text,fallback,issue}=explain(response,plan,run,trace.legacyReplay);
    trace.fallback=fallback;
    trace.groundingIssue=issue;
    if(fallback)trace.discarded=response;
    if(command && plan.simulation.apply_to_graph)return {type:"simulation",command,text};
    return {type:"answer",text:command?"Preview only.\n\n"+text:text};
  }
  const text=local?"That value is outside the supported slider settings. Which value within range should I use?":
    "I couldn't verify the requested changes. Please specify the controls and values.";
  if(local)trace.plan={intent:"clarify",simulation:{required:false,apply_to_graph:false,command:null},questions:[text],requires_clarification:true};
  return {type:"clarification",text};
}
