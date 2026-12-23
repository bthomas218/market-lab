import test from "node:test";
import assert from "node:assert/strict";
import cases from "./fixtures/cases.ts";
import {evaluate} from "../evals/evaluate.ts";

test("transient failures are bounded and isolated from subsequent cases",async t=>{
  const item=cases.find(c=>c.id==="direct-001");
  const statuses=[429,503,503,401,200];
  t.mock.method(globalThis,"fetch",async()=>{
    const status=statuses.shift();
    if(status!==200)return new Response("private error",{status});
    const text=JSON.stringify({text:"The tax creates a wedge.",factIds:["production"]});
    return Response.json({status:"completed",output:[{type:"message",content:[{type:"output_text",text}]}]});
  });
  const failed=await evaluate(item,"fake","mock");
  assert.deepEqual(failed.failure,{stage:"explanation",category:"http",status:503});
  assert.equal(failed.trace.calls,3);
  assert.equal(failed.trace.retries,2);
  assert.doesNotMatch(JSON.stringify(failed),/private error/);
  assert.equal((await evaluate(item,"fake","mock")).trace.calls,1);
  assert.deepEqual((await evaluate(item,"fake","mock")).errors,[]);
});
