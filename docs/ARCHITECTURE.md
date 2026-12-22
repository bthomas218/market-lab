# MarketLab architecture

Vite builds a static React and TypeScript app. Tailwind CSS and theme variables style the dashboard. The browser keeps the theme in local storage and the scenario in React state.

## Model

`src/market.ts` exposes a pure solver independent of React. For price P, shifts D and S in quantity units and positive elasticity magnitudes Ed and Es, the lines are

- Qd(P) = 60 + D − 3 Ed (P − 20)
- Qs(P) = 60 + S + 3 Es (P − 20)
- P* = 20 + (D − S) / (3 (Ed + Es))
- Q* = Qd(P*) = Qs(P*)

Elasticities are calibrated at the unshifted point (60, $20). The slope multiplier 3 equals 60/20. Each elasticity defaults to 2/3 (displayed as 0.67), reproducing Qd = 100 − 2P and Qs = 20 + 2P. Elasticity varies along each line. Shifts range from −20 to 20 and elasticity magnitudes from 1/3 to 2. These bounds keep equilibrium in the fixed viewport. Changes use the original price and quantity as denominators.

## Rendering and extensions

`src/main.tsx` updates the scenario on each range input event. The solver computes the intersection directly. `src/Chart.tsx` draws clipped SVG lines from their endpoints, with a default view of 0–120 units and $0–40. Zoom changes the domain explicitly and slider input keeps it fixed. The graph uses a static SVG grid with five subdivisions per major interval. Pointer coordinates stay local to the chart. No network requests, sampled datasets or animation delays are needed for graph updates.

For taxes, subsidies and tariffs, extend the solver with policy inputs and separate buyer and seller prices. For binding price limits, return quantities demanded, supplied and traded separately from the unconstrained equilibrium. Render these results as additional chart layers. Validate generated scenarios against the supported input ranges before passing them to the same solver. Add model cases in `tests/market.test.ts`.
