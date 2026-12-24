import { solve, tradeDefaults, statistics, applyTrade, applyLimit, applyUnitPolicy } from "./market.ts";
import type { MarketObservation } from "./observations.ts";
import type { Simulation } from "./simulation.ts";

export function startWorld(row: MarketObservation) {
  const scenario = {
    demandShift: 0, supplyShift: 0,
    demandElasticity: -row.demand, supplyElasticity: row.supply,
  };
  return {
    row, anchor: solve({...scenario}, row), scenario,
    trade: {...tradeDefaults, worldPrice: row.price, quota: row.quantity / 10},
    policy: null as Simulation["policy"],
  };
}

export function simulateWorld({row, anchor, scenario, trade, policy}: ReturnType<typeof startWorld>) {
  const market = solve(scenario, row);
  const base = statistics(anchor, null).welfare;
  const t = trade.open ? applyTrade(market, trade, policy) : null;
  const unit = !t && policy && "amount" in policy ? applyUnitPolicy(market, policy) : null;
  const outcome = !t && policy && "price" in policy ? applyLimit(market, policy) : null;
  const closed = statistics(market, policy);
  const result = t ?? closed.intervention;
  const welfare = t?.welfare ?? closed.welfare;
  const rows: [string, number, number][] = [
    ["Buyer price", row.price, result.buyerPrice],
    ["Seller price", row.price, result.sellerPrice],
    [t ? "Consumption" : "Quantity traded", row.quantity, t?.consumption ?? closed.intervention.traded],
    ["Consumer surplus", base.consumer, welfare.consumer],
    ["Producer surplus", base.producer, welfare.producer],
    ["Government balance", 0, result.governmentBalance],
    ["Total welfare", base.totalSurplus, welfare.totalSurplus],
    ["Deadweight loss", 0, welfare.deadweightLoss],
  ];
  if (t) rows.push(["Production", row.quantity, t.production], ["Imports", 0, t.imports],
    ["Exports", 0, t.exports], ["Tariff revenue", 0, t.tariffRevenue], ["Quota rent", 0, t.quotaRent]);
  if (result.shortage) rows.push(["Shortage", 0, result.shortage]);
  if (result.excessSupply) rows.push(["Unsold supply", 0, result.excessSupply]);
  const valid = rows.every(([,a,b]) => Number.isFinite(a) && Number.isFinite(b)) &&
    Math.min(market.price, market.quantity, result.buyerPrice, result.sellerPrice, closed.intervention.traded) >= 0;
  return {market, t, unit, outcome, rows, valid};
}

export function surplusSummary(rows: ReturnType<typeof simulateWorld>["rows"]) {
  const surplus = rows.slice(3, 5);
  if (surplus.every(([, a, b]) => Math.abs(a - b) < 0.0005)) {
    return "Consumer and producer surplus match the baseline.";
  }
  const changes = surplus.map(([label, baseline, current]) => {
    const delta = current - baseline;
    if (Math.abs(delta) < 0.0005) return label + " is unchanged";
    const amount = Math.abs(delta).toLocaleString("en-US", { maximumFractionDigits: 3 });
    return label + (delta > 0 ? " rises" : " falls") + " by $" + amount + "M";
  });
  return changes.join(". ") + ". Changes are relative to the baseline.";
}
