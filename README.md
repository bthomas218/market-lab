# MarketLab

Explore a competitive market in your browser. Drag either shift slider to change the number of units bought or sold at every price. Adjust elasticity to explore how price sensitivity affects the result.

## Run locally

Use Node.js 24 or newer and npm. From the project root run

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173). No Python environment, API key or backend is needed.

- `npm test` runs the economic model tests using Node's test runner.
- `npm run build` checks TypeScript and creates a production build in `dist/`.
- `npm run preview` serves the built app locally.

## Try a scenario

Raise demand by 12 units. With the other settings unchanged, price rises from $20 to $23 (+15%) and quantity rises from 60 to 66 (+10%). The dashed demand line shows the original market. Hover to read coordinates. Reset restores all four sliders and keeps the selected theme and zoom.

Use **Original curves** to compare against the starting market and **Equilibrium guides** to project the intersection onto the axes. The graph toolbar zooms in or out around the equilibrium. The home button restores the original graph view without changing the sliders. On narrow screens, the graph stays above the scrolling controls.

See the [architecture and equations](docs/ARCHITECTURE.md) and [roadmap](docs/ROADMAP.md).
