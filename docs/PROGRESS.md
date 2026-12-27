# MarketLab progress and handoff

**Phase 5.7** — Real World AI Economist implemented locally. Offline fixtures cover scenario changes and mocked provider responses. Live provider behavior remains unverified.

## Previous handoff

**2026-12-27 · Phase 5.6** — Historical Analyst implemented locally. The changes are uncommitted on top of `1082c2e`. Live verification of the latest Analyst fixes remains open.

## Where the project stands

Phases 1–4 and the [market workspace refinements](WORKSPACE_REVIEW.md) are complete. All three tabs open with a usable chart, share responsive controls and support zoom. Historical Market passes its observed baseline and edited elasticities into Real World Market for policy, trade and welfare comparisons.

| Tab | Current AI behavior |
| --- | --- |
| Hypothetical | Economics Tutor explains the model, previews or applies validated changes and supports Undo. |
| Historical | Read-only Analyst explains the chart, sources and elasticity assumptions and compares years for the selected commodity. |
| Real World | AI Economist applies illustrative scenarios with solver comparisons and Undo. |

## Historical Analyst handoff

- The chart and worker share 15 US observations across five commodities from 2021–2023 in `shared/observations.ts`. The browser sends market, year and signed elasticities. The worker looks up observations and uses `shared/analyst.ts` for calculations and source links.
- `POST /api/analyst` shares the Tutor’s request protections and rate limit. The assistants share a chat panel and keep separate histories. Year and elasticity changes preserve context. Commodity changes clear Analyst history. Chart and tab changes cancel pending work.
- **Source fix.** The model previously saw figures without agency labels. The source starter now reads the catalog directly. Follow-ups receive source labels, and the worker checks for contradictory claims about missing sources.
- **Comparison fix.** Rejected explanations previously left only a numeric summary. Two-year comparisons now describe recorded changes in prose. The fallback explains a possible economic mechanism, and why questions also suggest evidence to investigate. Review prompt and validation behavior in `worker/src/orchestration/analyst.ts`. These checks remain heuristic.

## Verification and next steps

1. Run `npm test` and `npm run build` from the root. Both passed locally. Offline tests mock provider calls. Chromium checks with mocked replies covered both themes at 360, 390, 768, 1024 and 1440px, keyboard dismissal, context changes and delayed replies.
2. With explicit authorization for billable calls, check the latest Analyst behavior against a live provider. Ask “Where does this data come from?” on wheat, then ask which agency supplied it. Expect USDA NASS and matching links. On gasoline, compare 2022 and 2023 and ask why prices changed. Expect a price decline of about 10.45%, a rise of about 1.53% in product supplied, and a plausible explanation that acknowledges uncertainty. Check EIA citations and the consumption proxy label.
3. Check reverse-year requests before broadening comparisons. The current two-year summary sorts years chronologically even when the user requests the opposite direction.
4. Check Economist intent selection and explanations with an authorized live evaluation. Phase 6 deployment, CI and maintenance remain open in the [roadmap](ROADMAP.md).

See [Copilot](COPILOT.md) for setup and privacy and [AI evaluations](AI_EVALUATIONS.md) for offline replay and live evaluation costs.

## Historical Tutor evaluation evidence

The Phase 5.5 live run supersedes the earlier 57/60 offline replay. It achieved 100% execution, parameter and outcome accuracy with zero unauthorized edits. The sole failure was a false positive in the tariff explanation check. These scores apply only to the Hypothetical Tutor.

| Run | Local JSON filename | Strict | Behavioral | Key finding |
| --- | --- | --- | --- | --- |
| 5.1 live | 1797989910612.json | 42/60 | — | 64.71% execution accuracy |
| 5.2 live | 1797990545407.json | 50/60 | 52/60 | 100% execution, one unauthorized edit |
| 5.3 live | 1797991662412.json | 8/45 | 8/45 | 36 grounding flags, one error, incomplete |
| 5.4 live | 1798044331252.json | 55/60 | 55/60 | Five grounding flags, no provider errors |
| 5.5 live | 1798045019580.json | 59/60 | 59/60 | One grounding flag, no provider errors |
