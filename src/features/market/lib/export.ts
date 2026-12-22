import { zipSync, strToU8 } from "fflate";
import { applyTrade, baseline as defaultBaseline, solve, statistics, reference as defaultReference } from "./market.ts";
import { levels, type Simulation } from "./simulation.ts";

export const categories = {
  curves: "Supply and demand data",
  equilibrium: "Equilibrium statistics",
  welfare: "Consumer and producer surplus",
  intervention: "Government interventions",
  elasticity: "Elasticity calculations",
  parameters: "Simulation parameters and assumptions",
};
export type Category = keyof typeof categories;
export const all = Object.keys(categories) as Category[];

export function snapshot(sim: Simulation, selected: Category[], baseline = defaultBaseline) {
  const world = baseline !== defaultBaseline;
  const reference = world ? baseline : defaultReference;
  const { scenario, policy, display } = sim;
  const m = solve(scenario, reference);
  const closed = statistics(m, policy);
  const trade = sim.trade?.open ? applyTrade(m, sim.trade, policy) : null;
  const { welfare, elasticity, ...flows } = trade ?? closed;
  const i = trade ?? closed.intervention;
  const { price, quantity, priceChange, quantityChange } = m;
  const { left, level } = display.view;
  const points = new Set<number>();
  const includePolicy = selected.includes("intervention") && policy;
  if (selected.includes("curves")) {
    const span = world ? Math.max(2 * baseline.quantity,
      1.2 * Math.max(quantity, i.demanded, i.supplied)) : 120;
    const end = Math.ceil(
      Math.max(
        world ? 2 * baseline.quantity : 120,
        left + span * levels[level],
        world ? quantity : 0,
        includePolicy || trade ? i.demanded : 0,
        includePolicy || trade ? i.supplied : 0,
      ),
    );
    if (world) {
      for (let j = 0; j <= 120; j++) points.add(end * j / 120);
      points.add(baseline.quantity);
    } else for (let q = 0; q <= end; q++) points.add(q);
    points.add(quantity);
    if (trade)
      [trade.demanded, trade.supplied, trade.production, trade.consumption].forEach(q => points.add(q));
    else if (includePolicy)
      [i.demanded, i.supplied, closed.intervention.traded].forEach((q) => points.add(q));
  }
  const curves = [...points]
    .sort((a, b) => a - b)
    .map((q) => ({
      quantity: q,
      ...(trade && { worldPrice: trade.worldPrice, domesticPrice: trade.domesticPrice, buyerPrice: trade.buyerPrice }),
      demandPrice: m.demandPrice(q),
      supplyPrice: m.supplyPrice(q),
      ...(display.originalCurves
        ? {
            originalDemandPrice: baseline.demandPrice(q),
            originalSupplyPrice: baseline.supplyPrice(q),
          }
        : {}),
      ...(!trade && includePolicy && "price" in includePolicy
        ? {
            limitPrice: includePolicy.price,
            demandedEndpoint: q === i.demanded ? i.buyerPrice : null,
            suppliedEndpoint: q === i.supplied ? i.sellerPrice : null,
          }
        : {}),
      ...(!trade && includePolicy && "amount" in includePolicy
        ? {
            buyerPrice: q === closed.intervention.traded ? i.buyerPrice : null,
            sellerPrice: q === closed.intervention.traded ? i.sellerPrice : null,
          }
        : {}),
    }));
  const groups = {
    equilibrium: { price, quantity, priceChange, quantityChange },
    welfare,
    intervention: trade ? { ...flows, kind: policy?.kind ?? "Off", ...policy } : i,
    elasticity: {
      demandSetting: scenario.demandElasticity,
      supplySetting: scenario.supplyElasticity,
      ...elasticity,
    },
    parameters: {
      ...scenario,
      ...(trade && { economy: "Open", worldPrice: trade.worldPrice, tariff: trade.tariff, quota: trade.quota, quotaEnabled: trade.quotaEnabled }),
      referencePrice: reference.price,
      referenceQuantity: reference.quantity,
      demandSlope: -m.demandSlope,
      supplySlope: m.supplySlope,
      currency: "USD",
      assumptions:
        "Linear curves, efficient rationing, no government purchases, negative marginal costs retained",
    },
  };
  const metrics = Object.fromEntries(
    Object.entries(groups).filter(([key]) =>
      selected.includes(key as Category),
    ),
  );
  return {
    application: "MarketLab",
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    ...sim,
    results: { ...metrics, ...(curves.length ? { curves } : {}) },
  };
}

export function csv(rows: unknown[][]) {
  return strToU8(
    rows
      .map((row) =>
        row
          .map((value) =>
            typeof value === "string"
              ? '"' + value.replaceAll('"', '""') + '"'
              : (value ?? ""),
          )
          .join(","),
      )
      .join("\r\n") + "\r\n",
  );
}
export function unit(key: string) {
  if (key === "quota") return "Units";
  if (key === "quotaBinding" || key === "quotaEnabled") return "";
  if (["priceChange", "quantityChange"].includes(key)) return "%";
  if (
    /Shift|[Qq]uantity|imports|exports|consumption|production|traded|demanded|supplied|shortage|excessSupply/.test(key)
  )
    return "Units";
  if (/Slope/.test(key)) return "Units/USD";
  if (/Setting|Point|Elasticity/.test(key)) return "Ratio";
  return ["status", "economy", "kind", "currency", "assumptions"].includes(key) ? "" : "USD";
}
export function archive(data: ReturnType<typeof snapshot>, files: Record<string, Uint8Array> = {}, metricUnit: (key:string)=>string = unit) {
  const { curves, ...metrics } = data.results;

  if (curves)
    files["marketlab-graph.csv"] = csv([
      Object.keys(curves[0]),
      ...curves.map((row) => Object.values(row)),
    ]);
  const rows = Object.entries(metrics).flatMap(([group, values]) =>
    Object.entries(values as Record<string, unknown>).map(([key, value]) => [
      categories[group as Category],
      key,
      value,
      metricUnit(key),
    ]),
  );
  if (rows.length)
    files["marketlab-metrics.csv"] = csv([
      ["Category", "Metric", "Value", "Unit"],
      ...rows,
    ]);
  return zipSync(files);
}
