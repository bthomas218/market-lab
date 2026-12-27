import { exact } from "./copilot.ts";
import { lookup, validEstimates } from "./observations.ts";
import { startWorld, simulateWorld } from "./world.ts";
import { validateSettings, type WorldSimulation } from "./worldSimulation.ts";

export function snapshotWorld({
  row: { market, year, demand, supply },
  scenario,
  policy,
  trade,
  horizon,
}: WorldSimulation) {
  return { market, year, demand, supply, scenario, policy, trade, horizon: horizon ?? "unspecified" };
}
type Context = ReturnType<typeof snapshotWorld>;
export type Shock = { side: "supply" | "demand"; event: string; percent: number };
export type Question = {
  context: Context;
  message: string;
  events: Shock[];
  history: { role: string; content: string }[];
};
export const controls = [
  "supply",
  "demand",
  "supplyElasticity",
  "demandElasticity",
  "Tax",
  "Subsidy",
  "Ceiling",
  "Floor",
  "clearPolicy",
  "open",
  "worldPrice",
  "tariff",
  "quota",
  "clearQuota",
] as const;
import { illustrativeShifts as sizes } from "./assumptions.ts";
export { sizes };
export type Command = {
  control: (typeof controls)[number];
  value: number;
  severity: keyof typeof sizes | "explicit";
  event: string;
  replace: number;
};
export type Reply = { text: string; commands?: Command[]; facts?: string[] };

export function reconstruct(c: Context) {
  exact(c, ["market", "year", "demand", "supply", "scenario", "policy", "trade", "horizon"]);
  const row = lookup(c.market, c.year);
  if (!row || !validEstimates(c.demand, c.supply) || !["short_run", "unspecified"].includes(c.horizon))
    throw Error("Invalid observation");
  const base = startWorld({ ...row, demand: c.demand, supply: c.supply });
  const { scenario, policy, trade } = c;
  exact(scenario, ["supplyShift", "demandShift", "supplyElasticity", "demandElasticity"]);
  exact(trade, ["open", "quota", "quotaEnabled", "worldPrice", "tariff"]);
  if (policy !== null) exact(policy, ["kind", "amount" in policy ? "amount" : "price"]);
  validateSettings(base, scenario, trade, policy);
  const state = { ...base, scenario, trade, policy };
  if (!simulateWorld(state).valid) throw Error("Invalid simulation");
  return state;
}

export function execute(q: Question, commands: Command[]) {
  if (!Array.isArray(commands) || !commands.length || commands.length > 10) throw Error("Invalid changes");
  const before = reconstruct(q.context);
  const scenario = { ...before.scenario },
    trade = { ...before.trade },
    notes: string[] = [];
  let policy = before.policy;
  const events: (Shock | null)[] = [...q.events];
  const used = new Set<string>();
  for (const cmd of commands) {
    exact(cmd, ["control", "value", "severity", "event", "replace"]);
    const { control: k, value: v, severity, event, replace } = cmd;
    const shock = k === "supply" || k === "demand";
    const field = ["Tax", "Subsidy", "Floor", "Ceiling", "clearPolicy"].includes(k)
      ? "policy"
      : k === "clearQuota"
        ? "quota"
        : k;
    if (
      !controls.includes(k) ||
      used.has(field) ||
      !Number.isFinite(v) ||
      typeof event !== "string" ||
      event.length > 80 ||
      !Number.isInteger(replace) ||
      replace < -1 ||
      (!shock && (severity !== "explicit" || replace !== -1))
    )
      throw Error("Invalid command");
    used.add(field);
    if (shock) {
      const old = events[replace];
      if (replace >= 0 && old?.side !== k) throw Error("Unknown event");
      if (severity !== "explicit" && (!Object.hasOwn(sizes, severity) || Math.abs(v) !== 1))
        throw Error("Invalid severity");
      const percent = severity === "explicit" ? v : v * sizes[severity];
      if (!Number.isInteger(percent) || Math.abs(percent) > 30) throw Error("Invalid shift");
      scenario[`${k}Shift`] += ((percent - (old?.percent ?? 0)) * before.row.quantity) / 100;
      if (old) events[replace] = null;
      if (percent) events.push({ side: k, event, percent });
      notes.push(
        `${k} shock: ${percent}%${severity === "explicit" ? "" : " (illustrative " + severity + " assumption, adjustable)"}`,
      );
      continue;
    }
    switch (k) {
      case "open":
        if (v !== 0 && v !== 1) throw Error();
        trade.open = !!v;
        break;
      case "tariff":
      case "worldPrice":
        trade[k] = v;
        break;
      case "quota":
        trade.quota = v;
        trade.quotaEnabled = true;
        break;
      case "clearQuota":
        trade.quotaEnabled = false;
        break;
      case "Tax":
      case "Subsidy":
        policy = { kind: k, amount: v };
        break;
      case "Floor":
      case "Ceiling":
        policy = { kind: k, price: v };
        break;
      case "clearPolicy":
        policy = null;
        break;
      case "demandElasticity":
      case "supplyElasticity":
        scenario[k] = v;
        break;
    }
    notes.push(
      k === "open"
        ? v
          ? "Open trade"
          : "Closed economy"
        : k === "clearQuota"
          ? "Import quota removed"
          : k === "clearPolicy"
            ? "Policy removed"
            : k + ": " + v,
    );
  }
  if (
    (trade.open && policy && "price" in policy && (used.has("open") || used.has("policy"))) ||
    (!trade.open && ["tariff", "quota", "worldPrice"].some((k) => used.has(k)))
  )
    throw Error("Incompatible controls");
  const changes = { scenario, trade, policy };
  const after = reconstruct({ ...q.context, ...changes });
  return {
    changes,
    events: events.filter((e): e is Shock => !!e).slice(-20),
    notes,
    before: simulateWorld(before),
    after: simulateWorld(after),
  };
}
