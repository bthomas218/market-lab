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

### Acceptance Criteria

- All features implemented in each phase should meet the specified requirements.
- The application should pass all automated tests.
- The user interface should be consistent with the style guide.
- Documentation should be updated to reflect any changes in functionality.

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

### Acceptance Criteria

- All features implemented in Phase 3 should meet the specified requirements.
- The application should pass all automated tests.
- The user interface should be consistent with the style guide.
- Documentation should be updated to reflect any changes in functionality.
- Controls work and graph renders accordingly
- The application should handle edge cases gracefully and provide meaningful error messages.
- Real-world economic data integration should be accurate and reliable.

**Phase 5: AI Integration**

- [ ] Integrate an LLM API
- [ ] Implement AI analyst sidebar
- [ ] Provide AI with current simulation context
- [ ] Implement structured simulation commands
- [ ] Validate AI-generated parameters
- [ ] Implement natural-language simulation controls
- [ ] Context aware functionallity depending on the active tab
  - [ ] Hypothetical: AI tutor explaining economic concepts and providing guidance on using the simulation
  - [ ] Historical: AI analyst providing insights and analysis based on historical data
  - [ ] Real World AI: AI Economic Analyst that can simulate economic scenarios based on user input

**Phase 6: Deployment and Maintenance**

- [ ] Upload code to github
- [ ] Deploy the application to a public hosting platform
- [ ] Implement automated testing and continuous integration
- [ ] Establish a maintenance schedule for updates and bug fixes

### Out of Scope

- Any features not explicitly listed in the roadmap phases are considered out of scope.
- External integrations not mentioned in the roadmap are out of scope.
- Any changes to the underlying architecture or technology stack are out of scope unless explicitly stated in a future phase.
