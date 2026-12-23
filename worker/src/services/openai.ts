import {fields,exact,applyCommand,type Question,type Reply} from "../../../shared/copilot.ts";
import {solve,applyTrade,applyUnitPolicy,applyLimit,calculateSurplus,explainPolicy} from "../../../shared/market.ts";
import {instructions} from "../prompts/tutor.ts";

function facts({scenario,trade,policy}:Question["sim"]){
  const market=solve(scenario);
  if(trade?.open) return {market,outcome:applyTrade(market,trade,policy)};
  const outcome=policy && ("amount" in policy?applyUnitPolicy(market,policy):applyLimit(market,policy));
  return {market,outcome,surplus:calculateSurplus(market,outcome),
    incidence:outcome && "buyerPrice" in outcome?explainPolicy(market,outcome):undefined};
}
const object=(properties:object)=>({type:"object",properties,required:Object.keys(properties),additionalProperties:false});
const schema=object({
  type:{type:"string",enum:["answer","simulation","clarification","refusal"]},
  text:{type:"string"},command:{anyOf:[{type:"null"},object(fields)]}
});
export async function tutor(q:Question,key:string,model:string):Promise<Reply>{
  const signal=AbortSignal.timeout(45000);
  async function ask(after?:object){
    const response=await fetch("https://api.openai.com/v1/responses",{
      method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},signal,
      body:JSON.stringify({model,store:false,max_output_tokens:1800,
        instructions:instructions+(after?" The validated scenario is in after. Return answer only. Explain its result including assumptions and what changed.":""),
        input:JSON.stringify({...q,current:facts(q.sim),after}),
        text:{format:{type:"json_schema",name:"tutor",strict:true,schema}}})
    });
    if(!response.ok) throw Error("Provider error");
    const data=await response.json() as {status:string;output:{type:string;content?:{type:string;text:string}[]}[]};
    const part=data.output.find(item=>item.type==="message")?.content?.[0];
    if(data.status!=="completed"||part?.type!=="output_text") throw Error("Incomplete");
    const result=JSON.parse(part.text);
    exact(result,["type","text","command"]);
    if(typeof result.text!=="string"||result.text.length>4000) throw Error("Bad response");
    if(result.type!=="simulation" && (!["answer","clarification","refusal"].includes(result.type)||
      result.command!==null||!result.text.trim())) throw Error("Bad answer");
    return result;
  }
  const {type,text,command}=await ask();
  if(type!=="simulation") return {type,text};
  let sim;
  try {sim=applyCommand(q.sim,command);}
  catch{return {type:"clarification",text:"Those settings aren't supported. Try values within the slider ranges."};}
  const result=await ask({sim,results:facts(sim)});
  if(result.type==="simulation") throw Error("Unexpected command");
  return result.type==="answer"?{type,text:result.text,command}:{type:result.type,text:result.text};
}
