# Market workspace review

⚠️ DEGRADED: single-context (independent critique agents and the Impeccable detector were unavailable)

The three workspaces now open on a usable chart. The clearest improvement is the path from a historical observation to a simulation with the same assumptions. The most demanding task remains interpreting multiple simultaneous policy changes on a narrow screen.

## Heuristic scores

Each score is a design judgment from 0 to 4. The first review used the same ten heuristics. These scores do not measure student outcomes.

| Heuristic | Hypothetical | Historical | Real World |
|---|---:|---:|---:|
| Status visibility | 4 | 4 | 4 |
| Match with economic concepts | 4 | 4 | 4 |
| User control | 4 | 3 | 4 |
| Consistency | 4 | 4 | 4 |
| Error prevention | 3 | 3 | 3 |
| Recognition over recall | 4 | 4 | 4 |
| Efficiency | 3 | 3 | 3 |
| Visual simplicity | 3 | 3 | 3 |
| Error recovery | 3 | 3 | 3 |
| Help | 3 | 2 | 2 |
| **Current** | **35/40** | **33/40** | **34/40** |
| First review | 31/40 | 24/40 | 26/40 |

## Remaining design tradeoffs

- **Hypothetical.** The graph and explanation are visible together. A quota plus a tax creates a long explanation. In usability sessions, check whether students can locate the key surplus changes before reading the details.
- **Historical.** The observed point and estimated curves are distinct. On phones the axis labels remain small. Check whether students use the larger observed values above the plot or try to read the ticks.
- **Real World.** Baseline changes and policy effects use different comparisons. Ask students to name the reference for each before interpreting a gain. The detailed table can require horizontal scrolling on small phones.

## Accessibility and browser evidence

Chromium checks covered 360, 390, 768, 1024 and 1440 CSS pixels. Tested states included the initial chart, changing commodities and estimates, historical handoff, a demand shift, a tax and an expanded comparison. No page or chart horizontal overflow appeared in those checks.

In both themes, keyboard checks covered switching modes, expanding controls, adjusting elasticity and shifts, selecting policies, changing trade inputs, zooming, restoring, passing a historical observation to simulation and opening the comparison. Direct entry loaded wheat and selecting another baseline loaded corn.

Guidepup Virtual Screen Reader 0.33.0 traversed the rendered document in each mode in both themes. Chromium’s accessibility tree showed no unnamed buttons, sliders, switches, combo boxes, spin buttons or images in the tested states. The audit found and corrected an exposed decorative home icon and elasticity sliders reporting internal tick limits. The virtual reader was installed temporarily outside the project. These checks do not establish compatibility with every native screen reader or certify WCAG conformance.

Measured contrast ratios use relative luminance of solid CSS colors on the panel surface. Header values use white on blue.

| Pair | Light | Dark |
|---|---:|---:|
| Body text | 13.93 | 12.94 |
| Secondary text | 5.61 | 7.47 |
| Interactive blue | 5.74 | 5.30 |
| Demand | 5.24 | 5.40 |
| Supply | 5.32 | 6.30 |
| Slider tracks and field borders | 3.19 | 4.47 |
| Header | 5.69 | 5.69 |

The key uses slope arrows, curve names and dashed references. Tax and subsidy markers also use circles and squares. The chart exposes a text description. Keyboard focus is outlined and motion can be reduced.

Questions skipped: read-only follow-up review.
