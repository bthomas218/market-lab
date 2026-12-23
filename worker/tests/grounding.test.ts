import test from "node:test";
import assert from "node:assert/strict";
import {sim} from "./fixtures/cases.ts";
import {localPlan} from "../src/orchestration/extract.ts";
import {validatePlan} from "../src/orchestration/validatePlan.ts";
import {execute} from "../src/orchestration/execute.ts";
import {explain} from "../src/orchestration/explain.ts";
import {tutor} from "../src/orchestration/orchestrator.ts";

for(const message of ["Set a tariff.","Introduce a tax","Add a subsidy","Set a price ceiling",
  "Apply a floor","Set a quota","Set the world price","Show an import tariff. Who pays more?"]){
  test("clarify locally before mutation: "+message,async t=>{
    t.mock.method(globalThis,"fetch",()=>assert.fail("Unexpected provider call"));
    const reply=await tutor({sim,message,history:[]},"fake","mock");
    assert.equal(reply.type,"clarification");
    assert.match(reply.text,/0–/);
    assert.ok(!("command" in reply));
  });
}

function scenario(message,initial=sim){
  const {plan,command}=validatePlan(localPlan({sim:initial,message,history:[]}),message);
  const run=execute(initial,command);
  return {run,answer:(text,factIds=[])=>explain({text,factIds},plan,run),legacy:text=>explain({text},plan,run,true)};
}
test("verify numbers against the named fact, including wrong-variable swaps",()=>{
  const {legacy:answer}=scenario("Set a $3 tax");
  assert.equal(answer("A $3 tax raises the buyer price to $21.50. Sellers receive $18.50.").fallback,false);
  for(const text of ["A $4 tax","Buyer price is $18.50.","Buyers pay $3.","Consumption is $57.","Imports are 999."])
    assert.equal(answer(text).issue,"unverified number");
});
test("reported execution differs from a proposal or conditional preview",()=>{
  const {answer}=scenario("Calculate a $3 tariff without changing my graph.");
  assert.equal(answer("If the graph were updated, buyers would pay more.").fallback,false);
  assert.equal(answer("The graph was updated.").issue,"unconfirmed execution");
  assert.equal(answer("I've applied the tariff.").issue,"unconfirmed execution");
});
test("distinguish student world price changes from tariff effects",()=>{
  assert.equal(scenario("What if the world price is $25?").legacy("The world price rises to $25.").fallback,false);
  const {answer}=scenario("Show a $2 tariff");
  assert.ok(answer("The world price falls.").fallback);
  assert.ok(answer("The tariff lowers the world price.").fallback);
  assert.ok(answer("Foreign exporters lower their price.").fallback);
});
test("binding floor separates offered quantity from realized production",()=>{
  const {run,answer}=scenario("Set a $25 price floor");
  assert.equal(run.proposed.metrics.quantitySupplied,70);
  assert.equal(run.proposed.metrics.production,50);
  assert.equal(answer("Quantity supplied rises and production falls.").fallback,false);
  const rejected=answer("Production rises.");
  assert.match(rejected.issue,/production/);
  assert.match(rejected.text,/production 60 → 50/);
  assert.match(rejected.text,/quantity supplied 60 → 70/);
});
test("binding status uses the actual quota",()=>{
  const {answer}=scenario("Set a quota of 50 units.");
  assert.ok(answer("The quota would bind.").fallback);
  assert.equal(answer("The quota does not bind.").fallback,false);
  assert.ok(scenario("Set a quota of 5 units.").answer("The quota is nonbinding.").fallback);
});
test("subsidy incidence and proposal language",()=>{
  const {answer}=scenario("Apply a $4 subsidy");
  assert.equal(answer("Proposed: subsidy applied.").fallback,false);
  assert.ok(answer("The more inelastic side receives less.").fallback);
});
test("follow-up comparisons start with the existing tariff",()=>{
  const first=scenario("Set a $2 tariff").run.settings;
  const {run,answer}=scenario("Set a $1 tariff",first);
  assert.equal(run.baseline.metrics.buyerPrice,17);
  assert.equal(run.proposed.metrics.buyerPrice,16);
  assert.equal(answer("The buyer price falls.").fallback,false);
  assert.ok(answer("The buyer price rises.").fallback);
});

test("conceptual tax questions do not require an amount",()=>{
  assert.equal(localPlan({message:"Show tax incidence",sim,history:[]}),undefined);
});

test("solver formats selected comparisons and rejects unsupported claims",()=>{
  const {answer}=scenario("Set a $3 tax");
  const result=answer("The tax creates a wedge.",["production","buyerPrice"]);
  assert.equal(result.fallback,false);
  assert.match(result.text,/scenario\nproduction 60 → 57 \(−3\)\nbuyer price \$20.00 → \$21.50/);
  assert.match(result.text,/seller price \$20.00 → \$18.50/);
  assert.match(result.text,/Buyers pay \$1.50 more/);
  for(const id of ["imports","constructor","madeUp"])assert.equal(answer("A wedge.",[id]).issue,"invalid fact reference");
  assert.equal(answer("Production falls to 57.").issue,"unverified number");
  assert.match(scenario("Apply a $4 subsidy").answer("Trade expands.").text,/production 60 → 64/);
  assert.match(scenario("Set a quota of 50 units.").answer("The quota does not bind.").text,/imports 20 → 20/);
});
test("equal domestic prices do not imply equal tariff incidence",()=>{
  const {answer}=scenario("Set a $5 tariff");
  const result=answer("Buyers and sellers split the burden equally.");
  assert.equal(result.issue,"incorrect tariff incidence");
  assert.match(result.text,/imports 20 → 0/);
  assert.match(result.text,/tariff revenue \$0.00 → \$0.00/);
});

test("qualifiers do not hide separate contradictory claims",()=>{
  assert.equal(scenario("Set a quota of 50 units.").answer(
    "A quota binds only when imports exceed the limit. This quota binds.").issue,"incorrect quota status");
  assert.equal(scenario("Set a $5 tariff").answer(
    "The burden is not equally split by default. Here buyers and sellers share it equally.").issue,"incorrect tariff incidence");
});
