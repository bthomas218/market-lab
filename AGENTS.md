# Agents

This document outlines instructions for working on the project for AI agents.

## Technology Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS and native SVG
- **Economic model:** Shared pure TypeScript in `shared/market.ts`
- **Backend:** Hono on Cloudflare Workers with Wrangler and native fetch
- **Version Control:** Git

## Guidelines

- Follow the architecture outlined in `docs/ARCHITECTURE.md`.
- Follow the roadmap outlined in `docs/ROADMAP.md`.
- Follow the style guide outlined in `docs/STYLEGUIDE.md` for consistent UI design and formatting.
- Ensure that any changes to the codebase maintain consistency with the architecture and roadmap.
- Update documentation in `docs/` and `README.md` whenever significant changes are made to the application

## Verification Commands

Run the following commands to verify the project before calling anything done successfully.

- `npm run build` to ensure the project compiles successfully.
- `npm test` to run the test suite and verify that all tests pass.

## Directory Structure

- `frontend/src/` - Contains the source code for the application.
  - `components/` - Shared React components used throughout the application.
  - `features/` - Feature-specific components and logic.
    - `charting/` - Components and logic related to charting and data visualization.
      - `components/` - Charting-specific React components
      - `utils/` - Utility functions for charting and data visualization.
    - `market/`
      - `components/` - Market-specific React components
      - `lib/` - Market-specific utility functions and logic.
    - `copilot/` - Components and logic related to the AI copilot feature.
      - `components/` - Copilot-specific React components
      - `tools/` - schema definitions and action mappers for the AI copilot feature.
      - `hooks/` - React hooks for the AI copilot feature. (useSimulationCopilot)
      - `api/` - Same-origin requests to the worker
- `frontend/tests/` - Model and application regression tests.
- `worker/` - Hono API with routes, middleware, services and prompts under `src/`, Wrangler config and worker tests.
- `shared/` - Pure solver, simulation parsing, command validation and API types.

Use npm workspaces and the single root lockfile. Run verification from the root. Keep provider credentials and calls exclusively in the worker. Validate commands in both environments. Mock provider calls in tests. See [Copilot](docs/COPILOT.md).

Keep tutor planning, command validation, solver execution and explanation separate in worker/src/orchestration/. Update shared assumptions alongside model changes. Add synthetic regression cases in worker/tests/fixtures/ and run npm test offline. Live evaluations are opt-in and billable. Leave them to the user unless explicitly authorized. See docs/AI_EVALUATIONS.md.
