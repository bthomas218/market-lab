# MarketLab architecture

Vite builds a static React and TypeScript app. Tailwind CSS and theme variables style the dashboard. The browser keeps the theme in local storage and the scenario in React state.

## Model

`shared/market.ts` exposes a pure solver independent of React. For price P, shifts D and S in quantity units and positive elasticity magnitudes Ed and Es, the lines are

- Qd(P) = 60 + D − 3 Ed (P − 20)
- Qs(P) = 60 + S + 3 Es (P − 20)
- P* = 20 + (D − S) / (3 (Ed + Es))
- Q* = Qd(P*) = Qs(P*)

Elasticities are calibrated at the unshifted point (60, $20). The slope multiplier 3 equals 60/20. Each elasticity defaults to 2/3 (displayed as 0.67), reproducing Qd = 100 − 2P and Qs = 20 + 2P. Elasticity varies along each line. Shifts range from −20 to 20 and elasticity magnitudes from 1/3 to 2. These bounds keep equilibrium in the fixed viewport. Changes use the original price and quantity as denominators.

## Rendering and extensions

`frontend/src/features/market/components/MarketApp.tsx` updates the scenario on each range input event. The solver computes the intersection directly. `frontend/src/features/charting/components/Chart.tsx` draws clipped SVG lines from their endpoints, with a default view of 0–120 units and $0–40. Zoom changes the domain explicitly and slider input keeps it fixed. The graph uses a static SVG grid with five subdivisions per major interval. Pointer coordinates stay local to the chart. No network requests, sampled datasets or animation delays are needed for graph updates.

Taxes, subsidies and tariffs use policy inputs and separate buyer and seller prices. Validate generated scenarios against the supported input ranges before passing them to the same solver. Add model cases in `frontend/tests/market.test.ts`.

## Price controls

The UI passes one optional ceiling or floor to `applyLimit` after solving for the unconstrained equilibrium. The effective price is min(P*, ceiling) or max(P*, floor). A limit equal to P* produces no gap. For binding limits, evaluate each curve at the controlled price and clamp quantities to zero. Assuming no government purchases or alternative markets, trade is the smaller of demand and supply. Excess demand is a shortage and excess supply is a surplus. The chart clips the segment to the viewport while the results show the full gap.

## Surplus

The solver exposes inverse prices for quantity x using the same slope magnitudes
d = 3 Ed and a = 3 Es as the forward curves.

- Pd(x) = 20 + (60 + D − x) / d
- Ps(x) = 20 + (x − 60 − S) / a

For transaction price P and traded quantity Q from the price-control outcome
(or equilibrium when controls are off), `calculateSurplus` integrates the
linear curves exactly.

- Consumer surplus = Q × (Pd(0) + Pd(Q) − 2P) / 2
- Producer surplus = Q × (2P − Ps(0) − Ps(Q)) / 2

Efficient rationing assigns trades to the highest-value buyers and lowest-cost
sellers. No trade yields zero gains. Negative marginal costs are retained.
Only the SVG polygons are clipped to the viewport.

## Per-unit policies

Row 5 selects one price limit or one unit policy. For a signed wedge w
(positive tax, negative subsidy), applyUnitPolicy computes buyer price
P* + aw/(a+d), seller price P* − dw/(a+d), and volume Q* − adw/(a+d).
Government revenue or expenditure equals |w| times volume. Each surplus
formula uses its own side's price. The graph keeps both original economic
curves and clips the government rectangle and surplus polygons to the view.

## Simulation files

React owns scenario, policy and display state including the chart viewport.
MarketLab JSON v1 contains application, schemaVersion, exportedAt, scenario
(shifts and exact elasticity settings), policy (null, price limit or unit policy),
display (theme, originalCurves, equilibriumGuides and view with level, left
and bottom) and results. Results can include curves, equilibrium, welfare,
intervention, elasticity and parameters. Import validates slider ticks, policy
and display values, reconstructs only known settings and ignores saved results.

CSV and JSON share a snapshot calculated on request. Graph samples include
whole quantities over at least 0–120 plus exact equilibrium and selected policy
endpoints. fflate packages selected CSV files in the browser. PNG rendering
copies the live plot with resolved styles into an SVG foreignObject and draws
it on a scaled canvas, preserving HTML labels alongside the SVG geometry.

Private surplus adds consumer and producer gains. Total surplus adds tax
receipts and deducts subsidy spending. Deadweight loss compares total surplus
with the same shifted market at unrestricted equilibrium. Point elasticities
multiply signed demand and supply slopes by the respective buyer or seller
price divided by quantity demanded or supplied. Zero denominators produce
JSON null or an empty CSV field. Slider elasticities remain positive magnitudes.

## Market workspace

MarketWorkspace shares the controls, chart and optional details layout across all three loaded modes. On narrow screens the chart precedes the controls and stays visible while scrolling when there is enough height. MarketApp passes the selected observation and signed estimates from Historical Market to createWorld, the same initializer used for a direct load. The summary, surplusSummary explanation and detailed comparison all read simulateWorld rows. Historical and simulation charts share GraphTools while retaining their own zoom calculations.

## Historical Market

A separate screen loads validated US snapshots from shared/observations.ts. Each preset indexes prices and quantities by year starting in 2021. USDA Crop Production 2023 Summary (pages 10, 24 and 51) reports thousands of bushels. Crop Values summaries (page 8) give marketing year prices. EIA annual quantities are thousands of barrels. Multiply gasoline by 42 gallons per barrel and divide all quantities by 1,000 to display millions. Prices are nominal USD.

The optional second argument to solve supplies the observed anchor. Zero shifts and the absolute values of signed elasticity inputs give slopes of magnitude |E|Q/P. The screen shares SVG graph paper and uses local axes centered on the anchor. Estimates apply only at that point. Crop defaults and gasoline supply are illustrative. Energy research estimates are proxies across years. The snapshot catalog is independent of simulation file formats.

## Open economy

The simulation calls applyTrade on the shifted market when trade.open is true.
The country takes world price as given. Clamp the domestic clearing seller
price (including any consumption policy) to the interval from world price
to world price plus tariff. If imports exceed an enabled quota, raise the
seller price until domestic demand less nonnegative supply equals the quota.
Then apply any domestic price limit. A ceiling at or above import cost can
leave unmet demand when imports are capped. Below that cost imports stop.
Exports can
absorb excess supply only at the lower endpoint. Otherwise ration local
trades efficiently and report unmet demand or unsold supply separately.

Consumption taxes raise the buyer price and subsidies lower it. Compute
consumer and producer surplus at actual consumption and production respectively.
National welfare adds tariff receipts, net consumption policy receipts and
domestic license holders’ quota rent. Rent equals actual imports times the
domestic seller price premium over world price plus tariff.
Deadweight loss uses unrestricted free trade at the same world price as its
benchmark. The graph shades losses between each curve and the world price
over the difference between actual and free-trade quantities.

JSON v1 accepts optional trade settings (open boolean, worldPrice $0–40,
tariff $0–10, both in $0.25 steps). Optional quotaEnabled and quota fields travel together
as a boolean and an integer from 0 to 260. Older files default to a disabled
10-unit quota. Missing trade settings restore closed mode
with $15 world price and zero tariff. Exported equilibrium remains the closed
reference. Government interventions include trade flows and prices in open mode.

## Real World Market

Opening Real World directly initializes the bundled 2023 US wheat observation. The historical loader supplies a snapshot to startWorld in frontend/src/features/market/lib/world.ts. Its fixed closed-economy reference uses observed price and quantity with the selected elasticity magnitudes. Curves and welfare are model estimates. Percentage shifts translate to absolute quantities before solving. simulateWorld compares actual policy or trade outcomes with the reference, using the existing welfare benchmarks. The chart accepts an optional anchor and commodity unit for scaling. Tab state lasts for the browser session until reload.

Both simulation tabs use tradeFeedback in frontend/src/features/market/lib/feedback.ts. It calls applyTrade again at the current world price with the current curves, no policy, no quota and a zero tariff. This isolates policy effects from the separate frozen baseline comparison.

Both simulation tabs render MarketControls. Each tab owns its simulation and reset behavior. Passing a historical observation scales shifts, policy amounts and trade controls to that baseline.

### Real World Market files

[MarketLab v2 example](examples/wheat-2023.json) extends the v1 envelope with
`mode: "real_world"`, a snake_case market identifier, country, bundled price and
quantity citations in `data_sources`, and the observed `baseline` with units.
The importer resolves the US catalog entry locally and checks its values and
citations. Unsupported years (including 2025) are rejected. No URL is fetched.

`modeling_assumptions` holds signed calibration elasticities, provenance,
linear competitive model assumptions, horizon and current economy mode.
Custom estimates use an unspecified horizon unless the file declares short run.
`simulation_parameters` records current signed elasticities, percentage shifts
and per-unit interventions. These must agree with the exact scenario settings
in quantity units and positive elasticity magnitudes, policy and trade.
Display settings restore the theme, overlays and viewport. The required results
object may be empty. Import recomputes results and reset uses the frozen baseline.

Graph exports sample 121 evenly spaced quantities plus exact baseline, equilibrium
and relevant intervention endpoints. Optional comparison rows contain baseline,
simulated value, absolute difference and units. Sources and assumptions are
independently selectable in CSV. PNG uses the active chart.

## Workspace boundaries

The root npm workspace runs Vite in frontend/ and Hono via Wrangler in worker/. Vite proxies /api to localhost port 8787 for development and preview. Production requires routing /api to the worker on the frontend origin. Both applications import pure TypeScript from shared/. Market library re-exports preserve existing imports.

The Hypothetical tutor sends a snapshot on submission. The worker validates it and computes outcomes independently. React validates the returned command again before updating economic state. Graph interaction and other tabs work offline once loaded. See [Copilot](COPILOT.md).

### Tutor orchestration

The Hono route delegates to worker/src/orchestration/. A structured plan identifies intent, simulation permissions, semantic commands and questions. Validation translates specific tariffs into the shared command format. The shared solver computes the current state, proposed outcome, comparison baseline and changes before an explanation request. Both prompts receive shared/assumptions.ts. The transport owns the shared timeout and has no authority to change the graph. Only validated public replies leave the worker. The browser compares the resulting economic state before showing Applied and Undo.

Phase 5.2 resolves complete control requests locally before calling the semantic planner. Both paths converge on validatePlan and execute. The optional lastParameter is derived from confirmed before and after settings in React. The worker never accepts an independent client-provided prior value. Evaluation traces stay internal.

The explanation stage derives an allowlist of formatted facts and direction labels from the shared solver. The worker checks model prose before returning it and retains fallback diagnostics only in the internal evaluation trace. The React client owns graph confirmation. Offline replay substitutes archived responses for the OpenAI transport.

### Historical Analyst

The Historical chart and Analyst read the same loaded observation. The worker resolves its identity from the shared catalog, computes historical facts and signed quantity responses with the shared solver, and requests one structured interpretation. Only catalog links and calculated fact lines accompany the checked prose. This route has no command execution or access to simulation state. Both assistants share the panel and HTTP protections while keeping separate conversation hooks.

### Real World Economist

The browser and worker share world simulation, file control validation and Economist command execution in shared/. POST /api/economist resolves catalog data, requests a structured scenario plan and qualitative mechanism, checks requested controls and runs the solver before producing comparisons. The browser validates and solves the batch again before applying it atomically. The Historical Analyst remains read-only. Manual controls remain available offline.

The production Wrangler environment packages frontend/dist with the marketlab Worker. Static assets serve the browser app and /api/* runs through Hono first. The release workflow supplies the exact workers.dev origin. The default production allowlist is empty so assistant requests fail closed without configuration. See [Maintenance](MAINTENANCE.md).
