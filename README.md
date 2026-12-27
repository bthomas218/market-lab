# MarketLab

[Open MarketLab](https://marketlab.bradythomas690.workers.dev)

Explore a competitive market in your browser. Drag either shift slider to change the number of units bought or sold at every price. Adjust elasticity to explore how price sensitivity affects the result.

Expand **Elasticity** to adjust price sensitivity and **Graph display** to change curve and guide visibility. Simulation sliders show positive magnitudes for both elasticities. Historical estimates use a negative demand elasticity. The home button resets only the graph view.

## Run locally

Use Node.js 24 or newer and npm. From the project root run

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173). The simulator runs without credentials. For the optional Hypothetical **Tutor**, Historical **Analyst** and Real World **AI Economist**, copy `worker/.dev.vars.example` to `worker/.dev.vars`, set `OPENAI_API_KEY`, and restart. OpenAI usage can incur charges. See [AI setup and privacy](docs/COPILOT.md).

- `npm test` runs frontend and worker tests using Node's test runner.
- `npm run build` checks TypeScript and creates a production build in `frontend/dist/` and dry-runs the worker build.
- `npm run preview` serves the built app with the local worker.
- `npm run dev:frontend` and `npm run dev:worker` start individual workspaces.

## Try a scenario

Raise demand by 12 units. With the other settings unchanged, price rises from $20 to $23 (+15%) and quantity rises from 60 to 66 (+10%). The dashed demand line shows the original market. Hover to read coordinates. Reset restores all four sliders and keeps the selected theme and zoom.

Use **Original curves** to compare against the starting market and **Equilibrium guides** to project the intersection onto the axes. The graph toolbar zooms in or out around the equilibrium. The home button restores the original graph view without changing the sliders. On narrow screens, the graph stays above the scrolling controls.

See the [architecture and equations](docs/ARCHITECTURE.md) and [roadmap](docs/ROADMAP.md).

## Price controls

Choose **Ceiling** or **Floor** in row 5 and drag the price limit from $0 to $40 in $0.25 steps. The top row keeps the unconstrained equilibrium for comparison. The row below shows the resulting price, quantities demanded and supplied, trade volume and gap.

- At the default settings a $15 ceiling creates a shortage of 20 units. Buyers demand 70 and sellers supply 50.
- A $25 floor creates a surplus of 20 units. Sellers supply 70 and buyers demand 50.
- In both cases 50 units trade. A nonbinding limit leaves the market at equilibrium.

The purple dashed line marks the limit. Its solid segment shows the gap. Zoom out if an endpoint falls outside the graph. Select **Off** to remove the limit while preserving shifts and elasticities. **Reset** also restores the four original sliders.

## Consumer and producer surplus

Red shading shows buyers’ gains from paying less than their willingness to pay.
Green shading shows sellers’ gains above their costs. At equilibrium in the
default market, each group gains $900. A $15 ceiling reduces trade to 50 units,
giving buyers $1,125 and sellers $625. A $25 floor reverses those amounts.

The model assumes the highest-value buyers and lowest-cost sellers trade first.
Totals include the full curves, even where shading extends outside the graph.
The default supply curve starts at −$10.

## Taxes and subsidies

Choose **Tax** or **Subsidy** in row 5 to replace any active price limit.
Adjust the amount from $0 to $10 per unit in $0.25 steps. The orange line
joins the buyer price (red) and seller price (green) at the traded quantity.
Solid orange shading shows tax revenue. Stripes show government subsidy cost.
The muted dot marks equilibrium before the policy. Use **Show policy** if
a price falls outside the current view.

With the default curves, a $4 tax reduces trade to 56 units and raises $224.
A $4 subsidy increases trade to 64 units and costs $256.

## Export and import

Choose **Export** in the header. All available data categories start selected.

- **CSV** downloads a ZIP. Supply and demand data produces `marketlab-graph.csv` with price coordinates by quantity. Other categories produce `marketlab-metrics.csv` with one metric per row. Select government interventions with curves to include policy endpoints. Import the CSVs into a spreadsheet or use Python to analyze them.
- **PNG** saves the current graph, theme, zoom and overlays at 1×, 2× (default) or 4×. Check the preview for dimensions. Hover guides and controls are excluded.
- **JSON** saves a reusable simulation. Clearing categories removes optional data. The scenario, intervention, theme, view and graph switches always remain.

Choose **Import**, drop or select a MarketLab JSON file, review the settings and confirm to replace the current graph. Results are recalculated locally. Cancel leaves the graph unchanged. Files stay in your browser until you download them.

## Historical Market

The graph opens on US wheat in 2023. Choose a market or reference year (2021–2023) to update it immediately. Inspect the linked USDA or EIA sources. **Simulate this market** carries the observation and your elasticity estimates into Real World Market. Confirm before replacing an existing simulation. Edit the signed elasticities to explore local approximations for wheat, corn, soybeans, gasoline or crude oil. Reset restores the estimates. The historical snapshots work offline. The model assumes the observed point clears the market, even when production differs from domestic consumption. Switching back preserves your simulation.

## International trade

In **Hypothetical Market**, choose **Open Economy** to reveal International trade in the
sidebar. Set the world price and import tariff in dollars per unit. With the
default curves, a $15 world price and $2 tariff yield a $17 domestic price,
12 imports, $24 in tariff revenue and $8 in deadweight loss. Raise the world
price to $25 to see exports. The tariff applies only to imports.

The graph shows world and domestic prices, with orange shading for tariff
revenue and purple shading for welfare loss. Domestic taxes and subsidies
apply to consumption. Switch back to Closed Economy to suspend trade or
use Reset to restore all default market inputs.

Enable **Import quota** under International trade to cap imports at 0–260
units. The slider starts at 10. A zero quota blocks imports and leaves exports
unrestricted. With the default curves, a $15 world price, a $2 tariff and an
8-unit quota, the domestic price rises to $18. Domestic license holders earn
$8 in quota rent (teal) and the government collects $16 in tariffs (orange).
Turn the quota off to compare outcomes without losing the slider setting.

### Real World Market

Real World Market opens with US wheat in 2023. Expand **Load another baseline** to change the market, year or estimates. Dashed curves show the calibrated baseline and solid curves show your simulation. Try a demand shift, a policy or open trade. **Restore baseline** restores the loaded assumptions. Load another baseline replaces them. The summary shows changes in buyer price, quantity and total welfare relative to the loaded baseline. The surplus explanation compares consumers and producers with the same baseline. In an open economy, policy insights also compare consumer and producer surplus with unrestricted free trade at the current world price, holding shifts and elasticities fixed. Expand **Detailed comparison** for all metrics. The comparison uses millions of commodity units and millions of USD, with prices in USD per unit.

Choose **Import** on Real World Market. Try the [2023 wheat simulation](docs/examples/wheat-2023.json) with a 10% supply reduction. Review the settings and confirm. **Restore baseline** restores the frozen calibration. Only complete MarketLab v2 exports for bundled US observations from 2021–2023 are supported here. Use Hypothetical Market for v1 files.

After loading a valid simulation, **Export** offers PNG, JSON and CSV. JSON always saves sources, assumptions and settings, even when optional results are cleared. The CSV ZIP can also include `marketlab-sources.csv`, `marketlab-assumptions.csv` and `marketlab-comparison.csv`.

### Source layout

- `frontend/src/main.tsx` mounts the app and loads global styles.
- `frontend/src/components/` contains shared UI.
- `frontend/src/features/charting/` groups SVG components and graph export utilities.
- `frontend/src/features/market/` groups market screens and controls in `components/` and observations, simulation state and data exports in `lib/`.
- `frontend/src/features/copilot/` contains the shared chat panel, assistant prompts and request lifecycle.
- `shared/` holds the solver, simulation parser, and tutor contract.
- `worker/` handles validation, rate limits and OpenAI requests.

### How we improved the AI tutor (Phases 5.1–5.5)

The Hypothetical Market tutor went from **42 to 59 passes on the same 60-case benchmark** using `gpt-5.4-mini` throughout. We improved how the app interprets requests, calculates outcomes and checks explanations. Those steps can fail independently. A tutor can set the right tax and calculate the right price, yet still give the student an unhelpful answer.

| Phase | Strict passes in live evaluation | Execution accuracy | Grounding flags |
| --- | ---: | ---: | ---: |
| 5.1 | 42/60 (70.0%) | 64.71% | 3 |
| 5.2 | 50/60 (83.3%) | 100% | 7 |
| 5.3 | 8/45 (17.8%, incomplete) | 97.06% | 36 |
| 5.4 | 55/60 (91.7%) | 100% | 5 |
| 5.5 | 59/60 (98.3%) | 100% | 1 |

A strict pass requires every applicable check to pass. Execution accuracy covers cases that require a calculation, including previews. A grounding flag means an explanation failed a check, even if the calculation was correct. The 5.3 run stopped after 45 attempts, so its score covers a different subset.

**5.1 — Measure each step.** We separated planning, command validation, simulation and explanation. The model proposed a plan, the worker checked it, and the shared economic solver calculated the outcome. The benchmark showed that the tutor often missed a requested simulation before it even reached the explanation step.

**5.2 — Resolve explicit controls locally.** Try “Set a $2 tariff” followed by “Now double it.” The worker can extract the amount and use the last confirmed control to resolve “it.” If the reference is ambiguous, the tutor asks for clarification. Execution reached 100%, though the benchmark still caught one unauthorized graph edit.

**5.3 — Check explanations against the solver.** We added checks for values and directions of change, clarified incomplete requests and introduced offline replay. The first validator was too strict. It could reject “quantity falls from 60 to 57” because it expected a single value next to a metric name. The tutor fell back to a calculated summary in 36 cases. Replay let us reproduce those failures without another paid run.

**5.4 — Let the solver write the numbers.** The model now explains the intuition and selects relevant facts by ID. The worker formats the values, units and changes from the correct baseline. For example, a $3 tax on the default market takes production from 60 to 57 units. The worker can show both values and the three-unit decrease without parsing them out of a sentence. We also added bounded retries and made the evaluation runner continue after isolated errors.

**5.5 — Refine the checks using failed cases.** We required an empty fact list for theory answers, distinguished a general rule about when quotas bind from a claim about the current quota, and taught the validator to recognize “not equally” in tariff explanations. The final run had no unauthorized edits. Its one failure was a false positive. The tutor correctly explained why an $8 tariff eliminated imports and revenue, but the validator mistook “the tariff is applied to positive imports” for a claim that the graph had changed.

These scores describe individual runs on synthetic prompts. They do not measure every aspect of teaching quality. See [Tutor behavior](docs/COPILOT.md) for how previews and graph updates work.

### Tutor evaluations

Run `npm test` for offline regression tests or `npm run eval:ai -- --list` to browse the cases. Use `npm run eval:replay -- <report-path>` to check archived responses offline. Replay cannot test a new prompt against the live model. See [AI evaluations](docs/AI_EVALUATIONS.md) for scoring details and optional paid runs.

### Real World AI Economist

Open Real World Market and choose AI Economist. Try “How would a drought affect this market?” on wheat, then “Make it severe.” Changes apply immediately. Undo restores the previous settings. The model uses bundled observations and illustrative shocks. See [Copilot](docs/COPILOT.md) for assumptions and privacy.

### Deployment and maintenance

[![CI](https://github.com/bthomas218/market-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/bthomas218/market-lab/actions/workflows/ci.yml)

After building, run `bash scripts/check-production.sh` to test the packaged app locally. Releases run manually from GitHub Actions on main. See the [release and maintenance guide](docs/MAINTENANCE.md).
