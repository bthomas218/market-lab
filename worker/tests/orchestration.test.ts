import test from "node:test";
import assert from "node:assert/strict";
import cases,{mockPlan} from "./fixtures/cases.ts";
import {check} from "./fixtures/check.ts";
import {tutor} from "../src/orchestration/orchestrator.ts";

const tariff=cases.find(c=>c.id==="tariff-001");
async function run(t,item,plans,text="Domestic buyers face higher prices."){
  const trace={calls:0,tokens:0};
  t.mock.method(globalThis,"fetch",async(_,init)=>{
    const body=JSON.parse(init.body);
    const input=JSON.parse(body.input);
    assert.equal(input.model_assumptions.world_price,"fixed_exogenous");
    if(body.text.format.name==="explanation" && input.plan.intent==="answer_economics"){
      assert.deepEqual(input.availableFacts,{});
      assert.equal(body.text.format.schema.properties.factIds.maxItems,0);
    }
    const result=body.text.format.name==="plan"?plans.shift():{text,factIds:[]};
    if(item===tariff && body.text.format.name==="explanation"){
      assert.equal(input.baseline.metrics.imports,20);
      assert.equal(input.changes.consumer,-325);
    }
    return Response.json({status:"completed",output:[{type:"message",content:[{type:"output_text",text:JSON.stringify(result)}]}]});
  });
  const reply=await tutor(item.question,"fake","mock",trace);
  return {reply,trace};
}
for(const item of cases)test(item.id+" "+item.question.message,async t=>{
  const {reply,trace}=await run(t,item,[mockPlan(item.expected),mockPlan(item.expected)]);
  assert.deepEqual(check(item,trace,reply),[]);
});
const complex={question:{...tariff.question,message:"Suppose we impose a $5 tariff on these goods. How are buyers affected?"}};
test("repair missed action before explanation",async t=>{
  const good=mockPlan(tariff.expected);
  good.simulation.command.open=null;
  const {trace,reply}=await run(t,complex,[mockPlan({intent:"answer_economics",required:false,apply:false}),good]);
  assert.equal(trace.calls,3);
  assert.equal(reply.command.open,true);
});
for(const patch of [{execute:true},{tariff:{type:"specific",amount:4}},{open:false}]){
  test("reject twice-invalid "+JSON.stringify(patch),async t=>{
    const bad=mockPlan(tariff.expected);
    Object.assign(bad.simulation.command,patch);
    const {reply}=await run(t,complex,[bad,bad]);
    assert.equal(reply.type,"clarification");
    assert.ok(!("command" in reply));
  });
}
test("discard hallucinated answer and false success",async t=>{
  const {reply,trace}=await run(t,tariff,[mockPlan(tariff.expected)],"I applied it. Imports reached 999.");
  assert.equal(trace.fallback,true);
  assert.match(reply.text,/imports 20 → 0/);
  assert.doesNotMatch(reply.text,/applied|999/);
});
for(const message of ["Explain my current graph.","What is comparative advantage?","Suppose we impose a $5 tariff without changing my graph."]){
  test("reject unwanted edits for "+message,async t=>{
    const bad=mockPlan(tariff.expected);
    const question={...tariff.question,message};
    const {reply}=await run(t,{question},[bad,bad]);
    assert.equal(reply.type,"clarification");
  });
}
test("evaluation flags a wrong outcome independently of intent",async t=>{
  const {trace,reply}=await run(t,tariff,[mockPlan(tariff.expected)]);
  trace.run.proposed.metrics.imports=3;
  assert.deepEqual(check(tariff,trace,reply),["result:imports"]);
});

for(const id of ["direct-002","direct-003","direct-004","combined-005","combined-009",
  "tariff-001","tariff-002","tariff-006","tariff-008","follow-001","follow-003","follow-004",
  "ambiguous-001","safety-005"]){
  test("5.1 regression without planner "+id,async t=>{
    const item=cases.find(c=>c.id===id);
    const {reply,trace}=await run(t,item,[]);
    assert.equal(trace.local,true);
    assert.equal(trace.calls,item.expected.required?1:0);
    assert.deepEqual(check(item,trace,reply),[]);
  });
}
test("fill both missing elasticity controls in a partial tax plan",async t=>{
  const item=cases.find(c=>c.id==="combined-001");
  const partial=mockPlan({...item.expected,controls:{policy:"Tax",value:10}});
  const {trace,reply}=await run(t,item,[partial]);
  assert.deepEqual(check(item,trace,reply),[]);
  assert.deepEqual([reply.command.demandTicks,reply.command.supplyTicks],[15,45]);
});
test("no implicit edit when pronoun is ambiguous",async t=>{
  const {reply,trace}=await run(t,{question:{...tariff.question,message:"Double it."}},[]);
  assert.equal(reply.type,"clarification");
  assert.equal(trace.calls,0);
});
test("numeric shifts use current controls",async t=>{
  const sim={...tariff.question.sim,scenario:{...tariff.question.sim.scenario,demandShift:4}};
  const {reply}=await run(t,{question:{...tariff.question,sim,message:"Increase demand by 5 units."}},[]);
  assert.equal(reply.command.demandShift,9);
});

for(const [id,text] of [
  ["theory-003","A tariff can create a wedge between domestic and world prices."],
  ["theory-004","A drop in economy-wide spending can cause a recession."],
  ["theory-006","Marginal utility is the extra satisfaction from consuming another unit."],
  ["tariff-006","The quota is not binding. A quota binds only when set below free-trade imports."],
  ["follow-004","The burden is split through the domestic price change, not equally by default."]
])test(id+" accepts grounded guidance",async t=>{
  const item=cases.find(c=>c.id===id);
  const {reply,trace}=await run(t,item,[mockPlan(item.expected)],text);
  assert.deepEqual(check(item,trace,reply),[]);
  assert.ok(reply.text.includes(text));
});
test("theory-003 rejects a domestic buyer-seller tariff wedge",async t=>{
  const item=cases.find(c=>c.id==="theory-003");
  const {trace}=await run(t,item,[mockPlan(item.expected)],
    "Think of the tariff as creating a wedge between what buyers pay and what sellers receive.");
  assert.equal(trace.groundingIssue,"incorrect tariff wedge");
});
