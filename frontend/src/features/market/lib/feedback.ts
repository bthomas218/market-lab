import { applyTrade, type Market, type TradeOutcome, type PriceLimit, type UnitPolicy } from "./market.ts";

const precision = new Intl.NumberFormat("en-US", {maximumFractionDigits: 3});
export const observedNumber = precision.format;

// Keep shifts and elasticities fixed to isolate policy effects from the historical comparison.
export function tradeFeedback(market: Market, trade: TradeOutcome, policy: PriceLimit | UnitPolicy | null, millions = false) {
  const free = applyTrade(market, {open: true, worldPrice: trade.worldPrice, tariff: 0});
  const money = (n: number) => "$" + (millions ? observedNumber(n) + "M" : n.toFixed(2));
  const notes = [];
  if (trade.shortage) notes.push("The price limit leaves some demand unmet.");
  else if (trade.excessSupply) notes.push("The price limit leaves some output unsold.");
  else if (trade.quotaBinding) notes.push(trade.quota ? "The quota caps imports and raises the domestic price." : "The zero quota blocks imports.");
  else if (trade.imports) notes.push("Imports cover the domestic shortfall at the world price plus the tariff.");
  else if (trade.exports) notes.push("Producers export extra output at the world price. Import tariffs do not apply.");
  else notes.push("Domestic buyers and sellers clear the market without trade.");

  if (policy && "amount" in policy && policy.amount > 0) {
    const tax = policy.kind === "Tax";
    notes.push(`The ${tax ? "tax" : "subsidy"} makes buyers pay $${millions ? observedNumber(policy.amount) : policy.amount.toFixed(2)} ${tax ? "more" : "less"} per unit than sellers receive.`);
  }
  if (trade.tariffRevenue > 0) notes.push("The government collects " + money(trade.tariffRevenue) + " in tariffs.");
  if (trade.quotaRent > 0) notes.push("Domestic license holders earn " + money(trade.quotaRent) + " in quota rent.");

  if (policy || trade.tariff || trade.quotaEnabled) {
    const effect = (key: "consumer" | "producer") => {
      const delta = trade.welfare[key] - free.welfare[key];
      if (Math.abs(delta) < (millions ? 0.0005 : 0.005)) return "is unchanged";
      return (delta > 0 ? "rises by " : "falls by ") + money(Math.abs(delta));
    };
    notes.push(`Compared with free trade at this world price and the same shifts, consumer surplus ${effect("consumer")} and producer surplus ${effect("producer")}.`);
  }
  return notes.join(" ");
}
