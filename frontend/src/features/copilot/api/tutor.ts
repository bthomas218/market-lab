import type {Question,Reply} from "../../../../../shared/copilot";
export async function ask(question:Question,signal:AbortSignal):Promise<Reply>{
  const response=await fetch("/api/tutor",{method:"POST",signal,
    headers:{"Content-Type":"application/json"},body:JSON.stringify(question)});
  if(response.status===429) throw Error("Request limit reached. Try again in a minute.");
  if(response.status===503) throw Error("Tutor temporarily unavailable. Please try again later.");
  if(!response.ok) throw Error("Tutor unavailable. Please try again.");
  return response.json();
}
