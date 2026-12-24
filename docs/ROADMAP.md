# Roadmap

The roadmap for the Marketlab application outlines the planned features and improvements over time. Key milestones include:

- **Phase 1: Core Functionality**
- [x] Implement basic supply and demand model
- [x] Add user controls for demand and supply shifts
- [x] Display equilibrium price and quantity
- [x] Visualize supply, demand, and equilibrium points on a graph
- [x] Implement dynamic updates to the graph as user controls change
- [x] Implement price ceiling and floor controls
- [x] Calculate and visualize shortages and surpluses under price controls

**Phase 2: Intermediate Features**

- [x] Implement elasticity controls for supply and demand
- [x] Implement taxes and subsidies controls
- [x] Implement consumer and producer surplus calculations
- [x] Add CSV, PNG and JSON exports and JSON simulation import

**Phase 3: International Trade**

- [x] Closed and Open economy modes
- [x] Implement world price modeling
- [x] Implement imports and exports
- [x] Implement tariffs
- [x] Implement import quotas
- [x] Calculate government tariff revenue
- [x] Calculate trade-related deadweight loss

**Phase 4: Historical Market Integration**

- [x] Implement elasticity-based curve calibration
- [x] Create real-world market presets (US snapshots, 2021–2023)
- [x] Add data citations and observation dates
- [x] Connect real-world data to existing simulation engine
- [x] Enable economic intervention controls
- [x] Display baseline vs. simulated curves
- [x] Compare historical and simulated economic metrics
- [x] Enable international trade controls
- [x] Export data sources and modeling assumptions

**Phase 5: AI Integration**

- [x] Split frontend and Hono worker workspaces with shared solver and validation
- [x] Add Cloudflare secrets and rate limiting

- [x] Integrate an LLM API
- [x] Implement AI analyst sidebar
- [x] Provide AI with current simulation context
- [x] Implement structured simulation commands
- [x] Separate intent, planning, solver execution and explanation
- [x] Phase 5.2 deterministic control extraction, follow-up context and evaluation diagnostics
- [x] Phase 5.3 solver-grounded explanations, missing-value clarification and offline replay
- [x] Phase 5.4 structured solver facts and resilient evaluation runs
- [x] Phase 5.5 theory schema, conditional quota checks and tariff incidence guidance
- [x] Add offline orchestration tests and opt-in live model evaluations
- [x] Validate AI-generated parameters
- [x] Implement natural-language simulation controls
- [ ] Context-aware functionality depending on the active tab
  - [x] Hypothetical: AI tutor explaining economic concepts and providing guidance on using the simulation
  - [ ] Historical: AI analyst providing insights and analysis based on historical data
  - [ ] Real World AI: AI Economic Analyst that can simulate economic scenarios based on user input

### Market workspace refinement

- [x] Share the workspace layout and show loaded charts first on phones.
- [x] Open Historical Market with an observation and carry its assumptions into Real World Market.
- [x] Summarize price, quantity and welfare changes above the simulation with an expandable comparison.
- [x] Group market shifts, elasticity and graph display in expandable sections. Keep policies visible.
- [x] Share graph zoom controls and distinguish restoring a baseline from resetting the view.
- [x] Move Hypothetical Market insights below the graph and compare consumer and producer surplus with the Real World baseline.
- [x] Explain observed versus estimated values and signed versus absolute demand elasticity. Make sources and assumptions expandable.
- [x] Highlight active policies and changed baseline elasticities.
- [x] Refine phone navigation, comparison scrolling, focus indicators and reduced motion. Check Chromium at 360, 390, 768, 1024 and 1440px across light and dark themes.
- [x] Run model and file regression tests and update the workspace style guide.
- [x] Align chart legends and numeric precision. Open each mode with a usable graph.
- [x] Explain changes in consumer and producer surplus under combined policies and trade.
- [x] Check both themes with a virtual screen reader, keyboard navigation, contrast measurements and non-color cues.
- [x] Repeat the [scored workspace critique](WORKSPACE_REVIEW.md) after the accessibility review.

**Phase 6: Deployment and Maintenance**

- [ ] Upload code to github
- [ ] Deploy the application to a public hosting platform
- [ ] Implement automated testing and continuous integration
- [ ] Establish a maintenance schedule for updates and bug fixes

### Out of Scope

- Any features not explicitly listed in the roadmap phases are considered out of scope.
- External integrations not mentioned in the roadmap are out of scope.
- Any changes to the underlying architecture or technology stack are out of scope unless explicitly stated in a future phase.
