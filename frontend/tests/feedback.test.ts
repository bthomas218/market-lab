import test from "node:test";
import assert from "node:assert/strict";
import { applyTrade, defaults, solve, tradeDefaults } from "../src/features/market/lib/market.ts";
import { observedNumber, tradeFeedback } from "../src/features/market/lib/feedback.ts";

const market = solve(defaults);
const trade = { ...tradeDefaults, open: true, tariff: 1 };
test("unit taxes compare realized surplus with free trade at the same world price", () => {
  const tax = {kind: "Tax", amount: 2} as const;
  const result = applyTrade(market, trade, tax);
  const text = tradeFeedback(market, result, tax);
  assert.match(text, /pay \$2.00 more/);
  assert.match(text, /in tariffs/);
  assert.match(text, /consumer surplus falls.*producer surplus rises/);
});
test("a binding quota pays license holders only when imports remain", () => {
  const subsidy = {kind: "Subsidy", amount: 2} as const;
  for (const quota of [0, 1]) {
    const result = applyTrade(market, {...trade, quotaEnabled:true, quota}, subsidy);
    const text = tradeFeedback(market, result, subsidy, true);
    assert.equal(text.includes("license holders"), quota > 0);
    assert.match(text, /less per unit/);
  }
});
test("rationing takes precedence over ordinary import guidance", () => {
  const ceiling = {kind: "Ceiling", price: 10} as const;
  const text = tradeFeedback(market, applyTrade(market, trade, ceiling), ceiling);
  assert.match(text, /unmet/);
  assert.doesNotMatch(text, /Imports cover/);
});
test("observation precision preserves energy prices and groups large quantities", () => {
  assert.equal(observedNumber(4.059), "4.059");
  assert.equal(observedNumber(1811.9774), "1,811.977");
});
