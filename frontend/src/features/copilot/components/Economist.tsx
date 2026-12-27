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
      {...{ active, open, close, detachedUndo: chat.undoIndex === -1 ? chat.revert : undefined }}
      name="Economist"
      title="AI Economist"
      subtitle={
        <p>
          {market} · United States · {year}
        </p>
      }
      intro="Describe an event to update the chart immediately. You can undo the last change. Scenarios are illustrative, not forecasts."
      thinking="Analyzing the market scenario…"
      prompts={[
        unit === "bushel"
          ? { label: "Simulate a drought", message: "How would a drought affect this market?", updatesChart: true }
          : { label: "Simulate a production disruption", message: "What if production were disrupted?", updatesChart: true },
        { label: "Increase demand by 15%", message: "What if demand rose by 15%?", updatesChart: true },
        { label: "Explain more elastic supply", message: "How would more elastic supply affect this market? Explain only." },
      ]}
      extra={(i) => {
        const facts = chat.lines[i].reply?.facts;
        return <>
          {!!facts?.length && <ul className="chatFacts">
            {facts.map(f => <li key={f}>{f}</li>)}
          </ul>}
          {chat.undoIndex === i && (
            <button disabled={chat.pending} onClick={chat.revert}>
              Undo changes
            </button>
          )}
        </>;
      }}
    />
  );
}
