import {Hono} from "hono";
import {bodyLimit} from "hono/body-limit";
import {validate} from "../middleware/validate.ts";
import {blocked} from "../orchestration/extract.ts";
import {tutor} from "../orchestration/orchestrator.ts";

export function chatRoute<Q extends {message:string}>(name:string, parse:(value:any)=>Q,
  run:(q:Q,key:string,model:string)=>Promise<object>) {
const route=new Hono<{Bindings:Env & {OPENAI_API_KEY?:string}}>();
route.use("*",async(c,next)=>{
  const origin=c.req.header("origin");
  if(!origin||!c.env.ALLOWED_ORIGIN.split(",").includes(origin)) return c.json({error:"Forbidden"},403);
  if(!/^application\/json(;|$)/i.test(c.req.header("content-type")??"")) return c.json({error:"Expected JSON"},415);
  return next();
});
route.post("/",bodyLimit({maxSize:32768,onError:c=>c.json({error:"Request too large"},413)}),async c=>{
  let q;
  try{q=parse(await c.req.json());}catch{return c.json({error:"Invalid request"},400);}
  if(blocked(q.message))
    return c.json({type:"refusal",...(name==="Analyst"?{facts:[],sources:[]}:{}),text:"I can help with economics and the market graph."});
  if(!c.env.OPENAI_API_KEY) return c.json({error:name+" unavailable"},503);
  const limit=await c.env.TUTOR_RATE_LIMITER.limit({key:c.req.header("cf-connecting-ip")??"local"});
  if(!limit.success) return c.json({error:"Rate limited"},429);
  try{return c.json(await run(q,c.env.OPENAI_API_KEY,c.env.OPENAI_MODEL));}
  catch{return c.json({error:name+" request failed"},502);}
});
return route;
}
export const route=chatRoute("Tutor",validate,tutor);
