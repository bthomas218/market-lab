import { type TradeSettings, type Scenario, type PriceLimit, type UnitPolicy } from "./market.ts";

export const levels = [2, 1.5, 1, 0.75, 0.5, 0.25];
export const initialView = { level: 2, left: 0, bottom: 0 };
export type Simulation = {
  trade?: TradeSettings;
  scenario: Scenario;
  policy: PriceLimit | UnitPolicy | null;
  display: {
    theme: "light" | "dark";
    originalCurves: boolean;
    equilibriumGuides: boolean;
    view: typeof initialView;
  };
};

export function parseSimulation(text: string): Simulation {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw Error("Choose a valid JSON file.");
  }
  if (data?.application !== "MarketLab" || data.schemaVersion !== 1)
    throw Error("Choose a MarketLab version 1 simulation.");
  const { scenario: s, policy: p, display: d } = data;
  function tick(n: number, min: number, max: number, scale = 1) {
    return (
      Number.isFinite(n) &&
      n >= min &&
      n <= max &&
      Math.round(n * scale) / scale === n
    );
  }
  if (
    !tick(s?.demandShift, -20, 20) ||
    !tick(s.supplyShift, -20, 20) ||
    !tick(s.demandElasticity, 1 / 3, 2, 30) ||
    !tick(s.supplyElasticity, 1 / 3, 2, 30)
  )
    throw Error("Check shift and elasticity slider values.");
  let policy: Simulation["policy"] = null;
  if (p !== null) {
    if (
      ["Ceiling", "Floor"].includes(p?.kind) &&
      tick(p.price, 0, 40, 4) &&
      !("amount" in p)
    )
      policy = { kind: p.kind, price: p.price };
    else if (
      ["Tax", "Subsidy"].includes(p?.kind) &&
      tick(p.amount, 0, 10, 4) &&
      !("price" in p)
    )
      policy = { kind: p.kind, amount: p.amount };
    else throw Error("Invalid government intervention or amount.");
  }
  const t = data.trade;
  if (t !== undefined && (typeof t?.open !== "boolean" ||
    !tick(t.worldPrice, 0, 40, 4) || !tick(t.tariff, 0, 10, 4) ||
    (("quota" in t || "quotaEnabled" in t) &&
      (typeof t.quotaEnabled !== "boolean" || !tick(t.quota, 0, 260)))))
    throw Error("Invalid international trade settings.");
  const v = d?.view;
  if (
    !tick(v?.level, 0, levels.length - 1) ||
    !tick(v.left, 0, Math.max(0, 120 - 120 * levels[v.level])) ||
    !tick(v.bottom, -50, 45) ||
    !["light", "dark"].includes(d.theme) ||
    typeof d.originalCurves !== "boolean" ||
    typeof d.equilibriumGuides !== "boolean"
  )
    throw Error("Invalid theme, graph toggles or zoom settings.");
  const { demandShift, supplyShift, demandElasticity, supplyElasticity } = s;
  const { theme, originalCurves, equilibriumGuides } = d;
  const { level, left, bottom } = v;
  return {
    ...(t && { trade: { open: t.open, worldPrice: t.worldPrice, tariff: t.tariff,
      ...(t.quota !== undefined && { quota: t.quota, quotaEnabled: t.quotaEnabled }) } }),
    scenario: { demandShift, supplyShift, demandElasticity, supplyElasticity },
    policy,
    display: {
      theme,
      originalCurves,
      equilibriumGuides,
      view: { level, left, bottom },
    },
  };
}
