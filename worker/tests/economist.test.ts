import test from "node:test";
import assert from "node:assert/strict";
import app from "../src/index.ts";
import { question, drought } from "./fixtures/economist.ts";
import { execute } from "../../shared/economist.ts";
import { observations } from "../../shared/observations.ts";

test("negative supply shocks, replacement and removal across the catalog", () => {
  for (const row of observations) {
    const q = question(row);
    const first = execute(q, [drought]);
    assert.ok(first.after.market.price > row.price && first.after.market.quantity < row.quantity);
    const next = { ...q, events: first.events, context: { ...q.context, ...first.changes } };
    const second = execute(next, [{ ...drought, replace: 0, severity: "severe" }]);
    assert.ok(Math.abs(second.changes.scenario.supplyShift + row.quantity * 0.2) < 1e-8);
    assert.equal(
      execute(next, [{ ...drought, replace: 0, severity: "explicit", value: 0 }]).changes.scenario
        .supplyShift,
      0,
    );
  }
});
test("combined shifts preserve policy and trade, reject invalid batches", () => {
  const q = question();
  q.context.trade.open = true;
  q.context.policy = { kind: "Tax", amount: q.context.trade.worldPrice / 100 };
  const result = execute(q, [drought, { ...drought, control: "demand", severity: "explicit", value: 7 }]);
  assert.deepEqual(result.changes.policy, q.context.policy);
  assert.ok(result.after.t!.imports > 0);
  assert.throws(() =>
    execute(q, [drought, { ...drought, control: "demand", severity: "explicit", value: 31 }]),
  );
  assert.throws(() => execute(q, [{ ...drought, control: "Floor", severity: "explicit", value: 0 }]));
});
test("mocked worker grounds results and rejects unintended edits", async (t) => {
  const origin = "http://localhost:5173";
  const env = {
    ALLOWED_ORIGIN: origin,
    OPENAI_API_KEY: "fake",
    TUTOR_RATE_LIMITER: { limit: async () => ({ success: true }) },
  };
  const plan = { intent: "simulate", text: "Prices fall by 50%", commands: [drought] };
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      status: "completed",
      output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify(plan) }] }],
    }),
  );
  const request = (q = question()) =>
    app.request(
      "/api/economist",
      { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(q) },
      env,
    );
  const reply = await (
    await request({ ...question(), message: "Simulate rainfall shortages on wheat farms" })
  ).json();
  assert.deepEqual(reply.commands, [drought]);
  assert.match(reply.text, /price rises/);
  assert.doesNotMatch(reply.text, /50%/);
  assert.match(reply.facts[0], /14.286%/);
  for (const message of ["Why did prices rise?", "Do not change demand by 7%", "Explain only"]) {
    assert.equal((await (await request({ ...question(), message })).json()).commands, undefined);
  }
  const invalid = question();
  invalid.context.year = 2030;
  assert.equal((await request(invalid)).status, 400);
});

test("edited calibration, trade controls and subsidy survive a shock round trip", () => {
  const q = question();
  q.context.demand = -0.55;
  q.context.scenario.demandElasticity = 0.55;
  const command = { ...drought, severity: "explicit" as const };
  const price = q.context.trade.worldPrice;
  const applied = execute(q, [
    drought,
    { ...command, control: "open", value: 1 },
    { ...command, control: "tariff", value: price / 100 },
    { ...command, control: "Subsidy", value: price / 100 },
    { ...command, control: "supplyElasticity", value: 0.75 },
  ]);
  const removed = execute({ ...q, context: { ...q.context, ...applied.changes }, events: applied.events }, [
    { ...command, replace: 0, value: 0 },
  ]);
  assert.equal(removed.changes.scenario.supplyShift, 0);
  assert.equal(removed.changes.scenario.demandElasticity, 0.55);
  assert.equal(removed.changes.scenario.supplyElasticity, 0.75);
  assert.deepEqual(removed.changes.policy, applied.changes.policy);
  assert.deepEqual(removed.changes.trade, applied.changes.trade);
});

test("common scenarios execute in sequence without provider interpretation", async (t) => {
  const provider = t.mock.method(globalThis, "fetch", async () => {
    throw Error("Unexpected provider call");
  });
  const origin = "http://localhost:5173";
  const env = {
    ALLOWED_ORIGIN: origin,
    OPENAI_API_KEY: "fake",
    TUTOR_RATE_LIMITER: { limit: async () => ({ success: true }) },
  };
  const q = question();
  async function send(message: string) {
    q.message = message;
    const response = await app.request(
      "/api/economist",
      { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(q) },
      env,
    );
    assert.equal(response.status, 200);
    const reply = await response.json();
    if (reply.commands) {
      const result = execute(q, reply.commands);
      q.context = { ...q.context, ...result.changes };
      q.events = result.events;
    }
    return reply;
  }
  await send("What if demand rose by 15%?");
  const elasticity = await send("What would happen if the supply elasticity increased?");
  assert.match(elasticity.text, /illustrative/);
  assert.equal(q.context.scenario.supplyElasticity, 0.5);
  await send("How would a drought affect this market?");
  const volume = observations.find((o) => o.market === "Wheat" && o.year === 2023)!.quantity;
  assert.ok(Math.abs(q.context.scenario.demandShift / volume - 0.15) < 1e-8);
  assert.ok(Math.abs(q.context.scenario.supplyShift / volume + 0.1) < 1e-8);
  const invalid = await send("Increase demand by 20%");
  assert.equal(invalid.commands, undefined);
  assert.match(invalid.text, /total shift/);
  assert.doesNotMatch(invalid.text, /quota/);
  assert.equal(provider.mock.callCount(), 0);
});

test("economist rejects unavailable and rate-limited requests before provider access", async () => {
  const origin = "https://marketlab.example";
  const request = (key: string) => app.request("/api/economist", {
    method: "POST", headers: {origin, "content-type": "application/json"},
    body: JSON.stringify(question()),
  }, {
    ALLOWED_ORIGIN: origin, OPENAI_API_KEY: key,
    TUTOR_RATE_LIMITER: {limit: async () => ({success: false})},
  });
  assert.equal((await request("")).status, 503);
  assert.equal((await request("fake")).status, 429);
});
