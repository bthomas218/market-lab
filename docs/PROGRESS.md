# Project Progress & Handoff State

**Last Updated:** 2026-12-23 02:12 UTC
**Current Branch / Worktree:** `main` — `/home/brady/workspace/github.com/bthomas218/marketlab`
**Last Commit:** `4398b7a` - feat: 5.2 baseline for the ai

## 1. Current Objective
* **Active Goal:** Restore reliable explanations for the Hypothetical Market tutor while preserving validated simulation commands and the original 60-case benchmark.
* **Status:** `IN_PROGRESS` — Phase 5.3 is uncommitted. Its live evaluation regressed. Phase 5.4 is a recommendation awaiting user direction.

## 2. Completed in Last Session
* [x] Added local clarification for incomplete interventions, read-only intent handling, solver-derived facts and direction checks. Separated quantity supplied from actual production and corrected tariff follow-up comparisons.
* [x] Added 16 grounding regression tests, fallback diagnostics and an offline replay command. Updated documentation.
* [x] Replayed the 5.2 archive with the 5.3 worker. **57/60 passed offline.** The replay reused old prose and could not test the new explainer prompt.
* [x] Investigated the user's 5.3 live run. **8 of 45 attempted cases passed**, 36 fell back for `unverified number`, and one error stopped the run. The last 15 cases, including safety and clarification, were never attempted.

## 3. Current Codebase & Environment State
* **Build / Typecheck:** `PASSING` — `npm run build` passed for Phase 5.3, including TypeScript and Wrangler dry-run. Re-ran `npm test` at handoff. All five frontend and three worker test files passed. Offline tests mock OpenAI.
* **Uncommitted Changes:** Preserve the following files. A fresh checkout of the last commit alone loses Phase 5.3.
  * Modified `worker/src/orchestration/{execute,explain,extract,orchestrator,validatePlan}.ts` and `worker/src/prompts/explainer.ts`. New `worker/src/orchestration/grounding.ts` and `worker/tests/grounding.test.ts` implement and test explanation checks.
  * Modified `package.json` and `worker/evals/run.ts`. New `worker/evals/replay.ts` replays archived responses.
  * Modified `README.md` and `docs/{AI_EVALUATIONS,ARCHITECTURE,COPILOT,ROADMAP}.md`. New `docs/PROGRESS.md` contains this handoff.
  * User-provided `phase5.3metrics.txt` is untracked. Preserve it. Detailed JSON reports under `worker/evals/reports/` are ignored and local to this worktree.
* **Active Background Processes / Migrations:** None observed. Node 24, npm workspaces, Vite frontend, Hono on Cloudflare Workers. No database migrations.

### Evaluation evidence

| Run | Local JSON filename | Strict | Behavioral | Key finding |
| --- | --- | --- | --- | --- |
| 5.1 live | 1797989910612.json | 42/60 | — | 64.71% execution accuracy |
| 5.2 live | 1797990545407.json | 50/60 | 52/60 | 100% execution, one unauthorized edit |
| 5.3 live | 1797991662412.json | 8/45 | 8/45 | 36 grounding flags, one error, incomplete |

All three used `gpt-5.4-mini`. In 5.3, intent was 100%, execution and parameters 97.06%, and benchmark outcomes 100% on attempted cases. No unauthorized edits were observed. The runner caught a generic error on `follow-006` after computing correct results. No HTTP status or root cause was captured.

## 4. Immediate Next Steps (Ordered)
1. **Reproduce offline.** Inspect `actual.discarded.text` and `actual.groundingIssue` in the 5.3 report. Run `npm run eval:replay -- worker/evals/reports/1797991662412.json`. Expect incomplete source data for `follow-006`. Preserve the 60 prompts and strict scoring.
2. **Proposed Phase 5.4.** If requested, replace free-form numerical parsing with structured references to allowlisted solver facts. Render amounts, differences, incidence and binding status deterministically. Reserve model prose for intuition and graph guidance. Preserve the public tutor response, preview behavior, Undo and browser confirmation.
3. **Add regression coverage.** Include correct baseline-to-proposed changes, tax burdens, binding floors, nonbinding quotas and incorrect equal tariff incidence. Track numerical accuracy, conceptual errors and explanation fallback separately.
4. **Improve evaluation reliability.** Capture sanitized error category, stage and HTTP status when available. Retry transient failures within a bounded budget. Continue after isolated failures and report incomplete coverage. Keep credentials and raw provider errors out of logs.
5. **Verify.** Run `npm test`, `npm run build`, `git diff --check` and replay both archives. Leave paid `npm run eval:ai` runs to the user. Seek a complete 60-case live run with at least 95% behavioral accuracy, 100% execution, parameter, outcome and clarification accuracy, zero unauthorized edits and at most two grounding flags.

## 5. Blockers, Traps & Do-Not-Repeat Decisions
* **Known issue:** The 5.3 prompt encourages numbers while the validator rejects ordinary phrasing such as “falls from 60 to 57” or “rises by $7.50.” Avoid expanding regexes indefinitely or disabling grounding. In `tariff-001`, the model incorrectly inferred equal incidence from equal domestic prices. With a fixed $15 world price and a $5 tariff, buyers pay more, domestic sellers receive more, imports fall from 20 to zero, and tariff revenue remains zero.
* **Constraint:** Keep AI limited to Hypothetical Market. Use the shared solver as the numerical authority. Only the browser can confirm a graph update. Keep OpenAI credentials in ignored `worker/.dev.vars` or Worker secrets. Never log or commit them.
* **Workflow:** Read `AGENTS.md`. Prefer minimal diffs, ask before adding dependencies, and never commit directly to main. Preserve the dirty worktree. Wrangler type generation may require sandbox approval to bind localhost.
* **Evaluation limits:** Mocked plans and archived outputs cannot establish live model accuracy. A new session without this worktree may lack the ignored reports. Do not run billable evaluations without explicit authorization.
