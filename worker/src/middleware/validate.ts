import {adjustable,controlValue,exact,snapshot,type Question} from "../../../shared/copilot.ts";
export function validate(q:Question){
  exact(q,["message","history","sim",...(q?.lastParameter!==undefined?["lastParameter"]:[])]);
  if(q.lastParameter!==undefined && (!adjustable.includes(q.lastParameter)||controlValue(q.sim,q.lastParameter)===undefined))
    throw Error("Invalid last parameter");
  if(typeof q.message!=="string"||!q.message.trim()||q.message.length>2000||
    !Array.isArray(q.history)||q.history.length>10) throw Error("Invalid request");
  for(const line of q.history){
    exact(line,["role","content"]);
    if(!["user","assistant"].includes(line.role)||typeof line.content!=="string"||line.content.length>4000)
      throw Error("Invalid history");
  }
  return {...q,sim:snapshot(q.sim)};
}
