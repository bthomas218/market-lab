import { lookup } from "../../../shared/observations.ts";
import { startWorld } from "../../../shared/world.ts";
import { snapshotWorld, type Question, type Command } from "../../../shared/economist.ts";
import { initialView } from "../../../shared/simulation.ts";

export const drought: Command = {
  control: "supply",
  value: -1,
  event: "drought",
  replace: -1,
  severity: "moderate",
};
export function question(row = lookup("Wheat", 2023)!): Question {
  const context = snapshotWorld({
    ...startWorld(row),
    display: { theme: "light", view: initialView, originalCurves: true, equilibriumGuides: true },
  });
  return { context, events: [], history: [], message: "How would a drought affect this market?" };
}
