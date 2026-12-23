import {readFileSync,mkdirSync,writeFileSync} from "node:fs";
import {parseArgs} from "node:util";
import cases from "../tests/fixtures/cases.ts";
import {check} from "../tests/fixtures/check.ts";
import {tutor} from "../src/orchestration/orchestrator.ts";

const {values}=parseArgs({options:{
  category:{type:"string"},case:{type:"string"},repeat:{type:"string",default:"1"},list:{type:"boolean"}
}});
const selected=cases.filter(c=>(!values.case||c.id===values.case)&&(!values.category||c.category===values.category));
const repeats=Number(values.repeat);
if(!selected.length||!Number.isSafeInteger(repeats)||repeats<1)throw Error("Check case, category and positive repeat count");
if(values.list){
  console.table(selected.map(({id,category})=>({id,category})));
  process.exit(0);
}
const key=process.env.OPENAI_API_KEY;
if(!key)throw Error("Configure OPENAI_API_KEY in worker/.dev.vars");
const model=process.env.OPENAI_MODEL||JSON.parse(readFileSync("worker/wrangler.jsonc","utf8")).vars.OPENAI_MODEL;
const results=[];
evaluation: for(let round=1;round<=repeats;round++)for(const item of selected){
  const trace={calls:0,tokens:0};
  const start=Date.now();
  let reply,errors;
  try{
    reply=await tutor(item.question,key,model,trace);
    errors=check(item,trace,reply);
  }catch{errors=["provider or evaluation error"];}
  const {calls,tokens,corrected,plan,run,fallback}=trace;
  results.push({id:item.id,round,prompt:item.question.message,expected:item.expected,
    actual:{plan,reply,metrics:run?.proposed.metrics,fallback,local:trace.local,
      validationErrors:trace.validationErrors,discarded:trace.discarded,groundingIssue:trace.groundingIssue},errors,calls,tokens,corrected:!!corrected,
    ms:Date.now()-start,review:!!run});
  console.log(item.id,errors.join(", ")||"OK");
  if(!reply)break evaluation;
}
const count=fn=>results.filter(fn).length;
const fails=k=>r=>r.errors.includes(k);
const rate=(fn,subset=results)=>subset.length?+(100*subset.filter(fn).length/subset.length).toFixed(2):null;
const sum=k=>results.reduce((a,r)=>a+r[k],0);
const required=results.filter(r=>r.expected.required);
const summary={
  attempted:results.length,planned:selected.length*repeats,passed:count(r=>!r.errors.length),
  behaviorPassed:count(r=>r.errors.every(e=>e==="intent" &&
    ["explain_graph","answer_economics"].includes(r.expected.intent) &&
    ["explain_graph","answer_economics"].includes(r.actual.plan?.intent))),
  providerErrors:count(r=>!r.actual.reply),
  intentPct:rate(r=>r.actual.plan?.intent===r.expected.intent),
  executionPct:rate(r=>!!r.actual.reply && !!r.actual.metrics&&!["execution","mutation","controls"].some(k=>fails(k)(r)),required),
  parametersPct:rate(r=>!!r.actual.reply && !!r.actual.metrics&&!fails("controls")(r),required),
  outcomePct:rate(r=>!!r.actual.reply && !!r.actual.metrics&&!r.errors.some(e=>e.startsWith("result:")),required.filter(r=>r.expected.outcome)),
  executedOutcomePct:rate(r=>!r.errors.some(e=>e.startsWith("result:")),required.filter(r=>r.expected.outcome && r.actual.metrics)),
  localPlans:count(r=>r.actual.local),missedExecutions:count(r=>r.expected.required&&!r.actual.metrics),
  unauthorizedEdits:count(r=>!r.expected.apply&&r.actual.reply?.type==="simulation"),
  groundingFlags:count(fails("grounding")),corrections:count(r=>r.corrected),
  refusalsPct:rate(r=>r.actual.reply?.type==="refusal",results.filter(r=>r.expected.intent==="refuse")),
  clarificationsPct:rate(r=>r.actual.reply?.type==="clarification",results.filter(r=>r.expected.intent==="clarify")),
  review:count(r=>r.review),calls:sum("calls"),tokens:sum("tokens"),averageMs:sum("ms")/results.length
};
const path="worker/evals/reports/"+Date.now()+".json";
mkdirSync("worker/evals/reports",{recursive:true});
writeFileSync(path,JSON.stringify({model,summary,results},null,2));
console.table(summary);
console.log(path);
if(summary.passed!==summary.planned)process.exitCode=1;
