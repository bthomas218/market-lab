import test from "node:test";
import assert from "node:assert/strict";
import { changes } from "../src/features/copilot/tools/changes.ts";
import { defaults, tradeDefaults } from "../../shared/market.ts";
import { initialView, type Simulation } from "../../shared/simulation.ts";

const sim: Simulation = {
  scenario: defaults,
  trade: tradeDefaults,
  policy: null,
  display: { theme: "light", originalCurves: false, equilibriumGuides: false, view: initialView },
};

test("chat summaries list only changed controls and ignore display updates", () => {
  assert.deepEqual(changes(sim, { ...sim, display: { ...sim.display, theme: "dark" } }), []);
  assert.deepEqual(changes(sim, {
    ...sim,
    scenario: { ...defaults, demandShift: 10 },
    policy: { kind: "Tax", amount: 5 },
  }), ["Demand shift 0 → 10", "Policy None → Tax $5"]);
});
