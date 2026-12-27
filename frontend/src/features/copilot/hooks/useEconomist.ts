import { useLayoutEffect, useRef, useState } from "react";
import { execute, snapshotWorld, type Shock, type Reply } from "../../../../../shared/economist";
import type { WorldSimulation } from "../../market/lib/worldSimulation";
import { ask } from "../api/economist";

type Entry = { role: string; content: string; reply?: Reply };
export function useEconomist(world: WorldSimulation, active: boolean, set: (w: WorldSimulation) => void) {
  const [lines, setLines] = useState<Entry[]>([]);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [events, setEvents] = useState<Shock[]>([]);
  const [undo, setUndo] = useState<{ world: WorldSimulation; events: Shock[]; index: number }>();
  const current = useRef<AbortController | null>(null);
  const latest = useRef(world);
  useLayoutEffect(() => {
    latest.current = world;
  });
  const context = snapshotWorld(world);
  const fingerprint = JSON.stringify(context);
  const expected = useRef(context);
  function cancel() {
    current.current?.abort();
    current.current = null;
    setPending(false);
  }
  useLayoutEffect(() => {
    const previous = expected.current;
    if (JSON.stringify(previous) !== fingerprint) {
      setUndo(undefined);
      setEvents((list) =>
        list.filter((e) => previous.scenario[`${e.side}Shift`] === context.scenario[`${e.side}Shift`]),
      );
      expected.current = context;
    }
    return () => {
      if (current.current) {
        cancel();
        setError("Chart or tab changed.");
      }
    };
  }, [active, fingerprint]);

  async function send(message: string, retry = false) {
    if (!message.trim() || current.current) return;
    const previous = retry ? lines.slice(0, -1) : lines;
    const history = previous
      .slice(-10)
      .map(({ role, content }) => ({ role, content: content.slice(0, 4000) }));
    const question = { message, history, context, events };
    while (history.length && new Blob([JSON.stringify(question)]).size > 32768) history.shift();
    const controller = (current.current = new AbortController());
    setError("");
    setPending(true);
    setLines([...previous, { role: "user", content: message }]);
    try {
      const reply = await ask(question, controller.signal);
      if (controller.signal.aborted) return;
      if (typeof reply.text !== "string" || (reply.facts && !reply.facts.every((f) => typeof f === "string")))
        throw Error("Invalid response");
      if (reply.commands) {
        const result = execute(question, reply.commands);
        const next = { ...latest.current, ...result.changes };
        expected.current = snapshotWorld(next);
        setUndo({ world, events, index: previous.length + 1 });
        setEvents(result.events);
        set(next);
      }
      setLines((list) => [...list, { role: "assistant", content: reply.text, reply }]);
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "Economist unavailable.");
    } finally {
      if (current.current === controller) cancel();
    }
  }
  return {
    lines,
    error,
    pending,
    send,
    undoIndex: undo?.index,
    revert() {
      if (!undo || pending) return;
      expected.current = snapshotWorld(undo.world);
      set({ ...undo.world, display: world.display });
      setEvents(undo.events);
      setUndo(undefined);
      setError("");
      setLines([...lines, { role: "assistant", content: "Last change undone." }]);
    },
    clear() {
      cancel();
      setLines([]);
      setError("");
      // Undo remains available, but cannot restore cleared conversation events.
      setUndo((previous) => previous && { ...previous, index: -1, events: [] });
      setEvents([]);
    },
  };
}
