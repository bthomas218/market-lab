import type { WorldSimulation } from "../../market/lib/worldSimulation";
import { useEconomist } from "../hooks/useEconomist";
import { ChatPanel } from "./ChatPanel";

export function Economist({
  world,
  set,
  active,
  open,
  close,
}: {
  world: WorldSimulation;
  set: (world: WorldSimulation) => void;
  active: boolean;
  open: boolean;
  close: () => void;
}) {
  const chat = useEconomist(world, active, set);
  const { market, year, unit } = world.row;
  return (
    <ChatPanel
      {...chat}
      {...{ active, open, close }}
      name="Economist"
      title="AI Economist"
      subtitle={
        <p>
          {market} · United States · {year}
        </p>
      }
      intro="Describe an event to update the chart immediately. You can undo the last change. Scenarios are illustrative, not forecasts."
      prompts={[
        unit === "bushel" ? "How would a drought affect this market?" : "What if production were disrupted?",
        "What if demand rose by 15%?",
        "How would more elastic supply affect this market? Explain only.",
      ]}
      extra={(i) => (
        <>
          {chat.lines[i].reply?.facts?.map((f) => (
            <p key={f} className="mt-2 font-medium">
              {f}
            </p>
          ))}
          {chat.undoIndex === i && (
            <button disabled={chat.pending} onClick={chat.revert}>
              Undo
            </button>
          )}
        </>
      )}
    />
  );
}
