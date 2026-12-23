import {ProviderError} from "../src/services/openai.ts";
import {check} from "../tests/fixtures/check.ts";
import {tutor} from "../src/orchestration/orchestrator.ts";

export async function evaluate(item,key,model){
  const trace={calls:0,tokens:0,evaluation:true};
  let reply;
  try{
    reply=await tutor(item.question,key,model,trace);
    return {trace,reply,errors:check(item,trace,reply)};
  }catch(error){
    const failure=error instanceof ProviderError?
      {category:error.message,stage:error.stage,status:error.status}:
      {category:"evaluation",stage:reply?"scoring":"orchestration"};
    return {trace,reply,errors:["provider or evaluation error"],failure};
  }
}
