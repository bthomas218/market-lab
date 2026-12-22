# Agents

This document outlines instructions for working on the project for AI agents.

## Technology Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS and native SVG
- **Economic model:** Client-side TypeScript in `src/features/market/lib/market.ts`
- **Version Control:** Git

## Guidelines

- Follow the architecture outlined in `docs/ARCHITECTURE.md`.
- Follow the roadmap outlined in `docs/ROADMAP.md`.
- Follow the style guide outlined in `docs/STYLEGUIDE.md` for consistent UI design and formatting.
- Ensure that any changes to the codebase maintain consistency with the architecture and roadmap.
- Update documentation in `docs/` and `README.md` whenever significant changes are made to the application

## Verification Commands

Run the following commands to verify the project before calling anything done successfully.

- `npm run build` to ensure the project compiles successfully.d
- `npm test` to run the test suite and verify that all tests pass.

## Directory Structure

- `src/` - Contains the source code for the application.
  - `components/` - Shared React components used throughout the application.
  - `features/` - Feature-specific components and logic.
    - `charting/` - Components and logic related to charting and data visualization.
      - `components/` - Charting-specific React components
      - `utils/` - Utility functions for charting and data visualization.
    - `market/`
      - `components/` - Market-specific React components
      - `lib/` - Market-specific utility functions and logic.
