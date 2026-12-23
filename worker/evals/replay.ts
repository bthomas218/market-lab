// Re-run a saved evaluation through the current worker without a provider or secret.
import {readFileSync} from "node:fs";
import cases from "../tests/fixtures/cases.ts";
import {check} from "../tests/fixtures/check.ts";
import {tutor} from "../src/orchestration/orchestrator.ts";

const report=JSON.parse(readFileSync(process.argv[2],"utf8"));
let passed=0,behavior=0,flags=0,unauthorized=0,unavailable=0;
for(const row of report.results){
  const item=cases.find(c=>c.id===row.id);
  if(!item || row.prompt!==item.question.message)throw Error("Fixture mismatch "+row.id);
  const {plan,discarded,reply}=row.actual;
  const prose=reply?.text.replace(/^Preview only\.\n\n/,"").split(/\n\n(?:Current graph|(?:Without tariff|Without intervention|Current) → scenario|World price fixed|Domestic buyers pay more\. The foreign price)/)[0];
  let missing;
  globalThis.fetch=async(_,init)=>{
    const name=JSON.parse(init.body).text.format.name;
    const value=name==="plan"?plan:row.actual.explanation??discarded??(prose && !row.actual.fallback?{text:prose}:null);
    if(!value){missing="Missing archived "+name;throw Error(missing); }
    return Response.json({status:"completed",output:[{type:"message",content:[{type:"output_text",text:JSON.stringify(value)}]}]});
  };
  const trace={legacyReplay:!report.explanationVersion,calls:0,tokens:0};
  let result;
  try{result=await tutor(item.question,"offline","replay",trace);}
  catch(e){unavailable++;console.log(row.id,missing??e.message);continue;}
  const errors=check(item,trace,result);
  if(!errors.length)passed++;
  else console.log(row.id,errors,trace.groundingIssue??"");
  if(errors.every(e=>e==="intent"&&["explain_graph","answer_economics"].includes(item.expected.intent)&&
    ["explain_graph","answer_economics"].includes(trace.plan?.intent)))behavior++;
  if(errors.includes("grounding"))flags++;
  if(!item.expected.apply&&result.type==="simulation")unauthorized++;
}
console.log(report.explanationVersion?"Structured replay":"Legacy prose replay");
console.table({planned:report.summary?.planned??report.results.length,total:report.results.length,passed,behavior,flags,unauthorized,unavailable});
