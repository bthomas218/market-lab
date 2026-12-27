import type { Question, Reply } from "../../../../../shared/economist";
export async function ask(question: Question, signal: AbortSignal): Promise<Reply> {
  const response = await fetch("/api/economist", {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(question),
  });
  if (response.status === 429) throw Error("Request limit reached. Try again in a minute.");
  if (response.status === 503) throw Error("Economist unavailable. Check the worker API key.");
  if (!response.ok) throw Error("Economist unavailable. Please try again.");
  return response.json();
}
