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
    const result=body.text.format.name==="plan"?plans.shift():{text};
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
test("repair missed action before explanation",async t=>{
  const good=mockPlan(tariff.expected);
  good.simulation.command.open=null;
  const {trace,reply}=await run(t,tariff,[mockPlan({intent:"answer_economics",required:false,apply:false}),good]);
  assert.equal(trace.calls,3);
  assert.equal(reply.command.open,true);
});
for(const patch of [{execute:true},{tariff:{type:"specific",amount:4}},{open:false}]){
  test("reject twice-invalid "+JSON.stringify(patch),async t=>{
    const bad=mockPlan(tariff.expected);
    Object.assign(bad.simulation.command,patch);
    const {reply}=await run(t,tariff,[bad,bad]);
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
for(const message of ["Explain my current graph.","What is comparative advantage?","Show a $5 tariff without changing my graph."]){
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
