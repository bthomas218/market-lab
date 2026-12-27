# Economics Tutor and Historical Analyst

Open Tutor on Hypothetical Market. Ask about the current graph or try “Show a $10 tax with inelastic demand and elastic supply.” Scenarios apply immediately. Undo restores the preceding economic controls until another edit. Clear conversation removes messages and follow-up context. Undo changes remains available until the next economic edit. Switching tabs cancels pending work.

On phones and small tablets, use the chevron to expand chat or return to the split view with the chart. Enter sends a question and Shift+Enter inserts a line break. While an answer is pending you can draft the next question. Press Escape to close chat and return focus to its launcher.

## Local setup

Run npm ci at the repository root. Copy worker/.dev.vars.example to worker/.dev.vars and set OPENAI_API_KEY. Run npm run dev. Open localhost:5173 or use localhost:4173 for preview after building. Both proxy /api to Wrangler on 8787. GET /api/health checks the worker independently of provider access.

For deployment, configure OPENAI_API_KEY with `npx wrangler secret put OPENAI_API_KEY` in worker/. Set ALLOWED_ORIGIN to the exact frontend origin in wrangler.jsonc. Route /api/* on that origin to the worker. OPENAI_MODEL defaults to gpt-5.4-mini. Never use a VITE_ secret.

## Contract

POST /api/tutor accepts JSON containing message (up to 2000 characters), history (up to ten user or assistant turns) and sim (the current Hypothetical settings and display). The body limit is 32 KiB. Responses contain type and text. Only simulation includes a command. Other types are answer, clarification and refusal.

Commands use absolute values. Reset starts with default economic settings. Null fields leave those settings alone. Elasticity ticks equal 30 times the reference magnitude. Policy uses keep, none or a supported intervention and its dollar value. See shared/copilot.ts for the complete contract. The worker computes outcomes and requests a second explanation for scenario changes. Invalid commands cannot update controls.

## Limits and privacy

Chat lives in browser memory. The worker sends recent messages, settings and calculated results to OpenAI with store disabled. Provider retention policies still apply. Avoid sensitive information. Each turn can cost up to three provider calls. No API key is needed for npm test.

The Cloudflare binding limits clients to approximately ten tutor requests per IP per minute per location. Shared networks may hit this limit together. Origin checks do not authenticate clients. Configure provider spending controls before public release. Scope prompts and injection filters can miss attacks. The model has no general-purpose tools. Only validated economic settings can change.

HTTP 400, 403, 413 and 415 indicate invalid requests, blocked origins, excess size and unsupported content types. Retry 429 after a minute. Check provider availability for 502 and worker secrets for 503.

## Planning and execution

The Hono orchestrator requests a structured intent and plan. It checks graph permissions, action cues, explicit monetary amounts, and supported settings. One correction attempt is available within the original 45-second deadline. Refusals and clarifications end the turn without changing controls.

Concrete scenarios update the graph by default. “Calculate a $3 tariff without changing my graph” requests a preview. The worker enables trade for an import tariff, then compares the scenario with the same market at zero tariff. The price of foreign goods stays fixed. A sufficiently high tariff can eliminate imports, leaving zero tariff revenue.

A separate explanation request receives shared assumptions and calculated facts. The solver formats the numerical summary. Detected unsupported claims trigger a fallback summary. These checks are heuristic and can miss errors in prose. Only the browser confirms an applied change after verifying its resulting state. See [AI evaluations](AI_EVALUATIONS.md).

## Phase 5.2 control interpretation

The worker first checks for blocked instructions and complete, recognizable requests. Direct monetary controls, trade settings, shifts, elasticities and simple follow-ups can skip the planning API call. They use the same validators, solver and explanation stage as model-generated plans. For complex prompts, extracted settings guide the planner. The worker fills missing elasticity or quota settings and checks explicit amounts for conflicts before execution.

The optional request field `lastParameter` names the single numeric control changed by the last confirmed tutor edit. The worker reads its value from the validated current snapshot. Undo, clearing the conversation, manual economic edits and multi-control changes invalidate the reference. “Now double it” asks for clarification if no single reference exists. Preview calculations leave the graph and edit reference unchanged.

## Phase 5.5 explanation checks

A request such as “Set a tariff” asks for the missing amount before any model call or graph change. The worker distinguishes a request to keep the graph unchanged from a question about the graph.

The solver provides proposed values and changes relative to a labeled benchmark. When a tariff or quota opens trade, the comparison starts with that market without the new restriction. When editing an active policy, the comparison starts with the previous settings. The summary distinguishes desired demand and supply from actual consumption and production.

The internal explainer returns qualitative `text` and `factIds` that prioritize solver lines in the full summary. Theory requests expose no selectable facts and require an empty list in both the provider schema and worker validation. Tariff guidance distinguishes domestic and world prices from the common price domestic buyers and sellers face. The worker rejects unknown IDs and digits or currency and percentage symbols in prose. It formats prices, quantities and signed changes directly from the solver. It also checks common phrases about changes, quota binding, foreign prices and whether the graph was updated. It falls back to calculated results when a claim cannot be verified. These are language heuristics. They can reject valid phrasing and miss paraphrased errors.

## Historical Analyst

Open Analyst on Historical Market and try “Compare 2022 and 2023” or “Why might prices have changed?” The Analyst explains one US commodity at a time using the bundled 2021–2023 observations. Possible causes are hypotheses. The data cannot identify a particular event or establish causation. Use **Simulate this market** for experiments.

POST /api/analyst accepts message, history and context. Context contains market, year, signed demand and supply elasticities. Each history line includes its own context. Changing commodities clears the conversation. Changing years or estimates preserves earlier turns and cancels pending requests. Switching tabs also cancels pending work.

The same message, history, body, origin and privacy limits apply. Both assistants share the rate limit. The source starter reads directly from the catalog without a provider call. A normal Analyst request sends recent messages, chart contexts, source labels, reporting period and calculated facts to OpenAI with storage disabled. The response includes type (answer, clarification or refusal), text, facts and sources. The worker supplies numbers and source links. Heuristic prose checks can miss errors or replace valid explanations with a factual summary.

## AI Economist

The Real World sidebar posts the selected US observation identifier, calibration, economic settings, up to ten recent messages and up to twenty active shock records to `/api/economist`. The worker shares the other assistants’ provider configuration and rate limit. Clear conversation removes messages and follow-up context while keeping current settings and the latest available Undo changes action.

A mild, moderate (default), severe or extreme event shifts a curve by 5%, 10%, 20% or 30% of observed quantity at every price. These are illustrative assumptions, not estimated probabilities or forecasts. Explicit whole percentages are supported within the cumulative ±30% slider range. Policy and trade amounts must match slider increments. Results compare the previous simulation with the new one. The workspace still compares with the frozen historical baseline.

Use Undo before another economic edit. Manual shift edits discard event tracking for that curve. Loading, importing or restoring a market starts a fresh conversation. Chat history is excluded from exports.

The worker handles common percentage shifts, crop droughts and directional elasticity requests directly. When no elasticity target is supplied, it moves the magnitude by 0.10 toward the requested direction, stopping at the slider boundary. This illustrative choice is adjustable. Compound scenarios still use the provider planner.
