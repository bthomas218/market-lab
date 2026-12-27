import type {AnalystQuestion,AnalystReply} from "../../../../../shared/analyst";
export async function ask(question:AnalystQuestion,signal:AbortSignal):Promise<AnalystReply>{
  const response=await fetch("/api/analyst",{method:"POST",signal,
    headers:{"Content-Type":"application/json"},body:JSON.stringify(question)});
  if(response.status===429) throw Error("Request limit reached. Try again in a minute.");
  if(response.status===503) throw Error("Analyst temporarily unavailable. Please try again later.");
  if(!response.ok) throw Error("Analyst unavailable. Please try again.");
  return response.json();
}
