import {readFileSync,mkdirSync,writeFileSync} from "node:fs";
import {parseArgs} from "node:util";
import cases from "../tests/fixtures/cases.ts";
import {evaluate} from "./evaluate.ts";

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
for(let round=1;round<=repeats;round++)for(const item of selected){
  const start=Date.now();
  const {trace,reply,errors,failure}=await evaluate(item,key,model);
  const {calls,tokens,corrected,plan,run,fallback}=trace;
  results.push({id:item.id,round,prompt:item.question.message,expected:item.expected,
    failure,retries:trace.retries??0,actual:{explanation:trace.explanation,plan,reply,metrics:run?.proposed.metrics,fallback,local:trace.local,
      validationErrors:trace.validationErrors,discarded:trace.discarded,groundingIssue:trace.groundingIssue},errors,calls,tokens,corrected:!!corrected,
    ms:Date.now()-start,review:!!run});
  console.log(item.id,errors.join(", ")||"OK");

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
  completed:count(r=>!r.failure),failed:count(r=>!!r.errors.length),unavailable:count(r=>!!r.failure),
  providerErrors:count(r=>r.failure && r.failure.category!=="evaluation"),retries:sum("retries"),
  explanationFallbacks:count(r=>r.actual.fallback),
  numericalFlags:count(r=>["unverified number","invalid fact reference"].includes(r.actual.groundingIssue)),
  conceptualFlags:count(r=>/^(incorrect|contradictory|reversed|foreign)/.test(r.actual.groundingIssue)),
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
writeFileSync(path,JSON.stringify({explanationVersion:1,model,summary,results},null,2));
console.table(summary);
console.log(path);
if(summary.passed!==summary.planned)process.exitCode=1;
