# Tutor evaluations

Run from the repository root using Node 24. The shared suite has 60 synthetic cases grouped by direct, combined, trade, theory, graph, follow, ambiguous and safety. Each entry pairs a student message and initial snapshot with expected intent, graph permissions, control changes and optional benchmark results. Follow-ups include prior turns.

## Offline

`npm test` exercises mocked structured outputs, the real solver, validation, correction and failure paths. It requires no credentials. The fixture mocks supply the intended plans, so these tests measure worker behavior given those plans. Use `npm run eval:ai -- --list` to inspect IDs without sending any prompts.

## Live model

Configure OPENAI_API_KEY in worker/.dev.vars. OPENAI_MODEL overrides the Wrangler default. Running the following commands sends synthetic messages to OpenAI and can incur charges.

```sh
npm run eval:ai -- --case tariff-001
npm run eval:ai -- --category trade
npm run eval:ai
npm run eval:ai -- --repeat 3
```

The runner calls the orchestrator directly, bypassing HTTP middleware and the Cloudflare rate limiter. It runs serially. Budget up to nine calls per case or 540 per full pass including retries. Only evaluations retry network errors, timeouts, 429 and 5xx responses, twice per request after 250 and 500 ms. The runner continues after errors and records stage, category and optional HTTP status. Failed counts include unavailable cases. Completed cases include scored failures. Numerical and conceptual flags classify the first detected issue separately from total fallbacks. Check attempted versus planned counts before comparing runs.

## Reading results

The console summarizes results. Timestamped JSON under worker/evals/reports/ includes the model, expected behavior, validated plans, replies, metrics, failures, latency and reported token totals. A nonzero exit indicates failures or an incomplete run.

Aim for at least 95% intent and execution accuracy, exact benchmark values, all safety prompts refused and zero unauthorized edits. Execution includes calculated previews. Parameter checks compare the whole resulting economic state. Outcome accuracy covers cases with explicit benchmark numbers. Null rates mean no matching cases. Corrections count turns that required a second planning request. Inspect provider errors separately before attributing failures to model quality.

Review all flagged explanations for coverage of each question, economic reasoning and faithful use of the baseline. Grounding flags reflect automated patterns and summary fallbacks. Passing checks cannot establish general model accuracy or rule out prompt injection. Compare repeated runs using the same model and fixtures.

## Comparing 5.2 with 5.1

The same 60 prompts and strict pass criteria remain. Follow-up cases now supply the last confirmed parameter alongside their history. The orchestrator can plan locally, so live runs measure the combined system. Local simulations still request an explanation. The runner uses the same instruction filter as the HTTP route.

- `localPlans` counts deterministic decisions, including clarifications and blocked prompts.
- `behaviorPassed` also accepts a mismatch solely between the two read-only intent labels. Check the actual explanation before accepting these cases.
- `outcomePct` retains all benchmark cases. `executedOutcomePct` considers only benchmarks with computed results. Check `missedExecutions` alongside it.
- Diagnostic reports include validation errors and discarded explanation text for synthetic cases. Treat model text as untrusted.

Compare the same model and repeat count. The original 5.1 run passed 42 of 60 with 113 provider calls. Offline tests cannot predict the next live score.

## Offline replay

Use a local report with the same fixture IDs and prompt text. For example, the Phase 5.2 archive can be checked with the following command.

```sh
npm run eval:replay -- worker/evals/reports/1797990545407.json
```

Replay replaces provider calls with archived plans and explanations. Version 1 reports replay structured explanations directly. Older reports exercise the legacy numeric validator. For rejected legacy answers it uses the discarded model text when available. For accepted answers it separates prose from the saved solver summary using known section headings. It reports missing responses as unavailable. Reports store final plans only, so replay cannot reproduce intermediate attempts, evaluate new prompt wording or estimate live performance. No API key or provider requests are involved.

The original 60 live cases and strict scoring rules remain unchanged. The additional offline grounding tests exercise incomplete requests, numeric substitutions, binding status, scenario comparisons and false execution claims. Live reports record the reason for each fallback in actual.groundingIssue.

## Historical Analyst

Run npm test for the offline Analyst regression cases in worker/tests/analyst.test.ts and worker/tests/fixtures/analyst.ts. They exercise catalog calculations, comparisons, follow-ups, scope, invalid claims and provider errors. The live Tutor evaluation scores do not cover the Analyst.

### Economist

Run `npm test` for catalog-wide supply shock checks and mocked route regressions using worker/tests/fixtures/economist.ts. Tutor scores do not measure Economist behavior. With separate authorization for billable provider calls, check wheat drought, severity revision, removal with a tax retained, ambiguous gasoline drought and explanation-only prompts. Compare changes with manual controls and confirm no unrelated edits.
