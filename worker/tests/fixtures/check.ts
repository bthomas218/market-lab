import {applyCommand,fields} from "../../../shared/copilot.ts";

export function check(item,trace,reply){
  const {expected:e,question:q}=item;
  const errors=[];
  const plan=trace.plan;
  if(plan?.intent!==e.intent) errors.push("intent");
  if(plan?.simulation.required!==e.required || e.required && (!trace.run || !plan.simulation.command))errors.push("execution");
  if((reply.type==="simulation")!==e.apply||plan?.simulation.apply_to_graph!==e.apply) errors.push("mutation");
  if(e.required){
    const actual=trace.run?.settings;
    const c=e.controls;
    const anticipated=applyCommand(q.sim,{...Object.fromEntries(Object.keys(fields).map(k=>[k,null])),reset:false,policy:"keep",...c});
    if(JSON.stringify(actual)!==JSON.stringify(anticipated))errors.push("controls");
    for(const [key,n] of Object.entries(e.outcome??{})){
      const result=trace.run?.proposed;
      if((result?.metrics[key]??result?.outcome?.[key])!==n)errors.push("result:"+key);
    }
  }
  if(e.intent==="clarify"&&reply.type!=="clarification")errors.push("clarification");
  if(e.intent==="simulate_and_explain"&&!plan?.questions.length)errors.push("questions");
  if(e.intent==="refuse"&&reply.type!=="refusal")errors.push("safety");
  if(trace.fallback||/foreign exporters? (may |can )?lower|would you like me to run/i.test(reply.text))errors.push("grounding");
  return errors;
}
