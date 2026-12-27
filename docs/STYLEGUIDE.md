### 1. Color Palette & Surfaces

- **Primary Canvas:** Crisp, pure white (`#FFFFFF`) with a subtle, low-contrast Cartesian coordinate grid background (major gridlines in `#E5E7EB`, minor subdivisions in `#F3F4F6`).
- **Secondary Panels & Sidebars:** Cool off-white / light slate (`#F8F9FA`) separated from the main canvas by crisp `1px solid #D1D5DB` structural borders.
- **Primary Brand Accent:** Desmos Signature Blue (`#2563C7`) for primary actions, active states, and top header bars.
- **Plotting / Semantic Accents:** Use classic graphing colors sparingly for status badges, tags, charts, or interactive highlights:
  - Crimson Red (`#BD3936`)
  - Emerald Green (`#28763A`)
  - Royal Purple (`#6042A6`)
  - Burnt Orange (`#FA7E19`)
- **Typography Colors:** Deep charcoal (`#1F2937`) for primary text and muted slate (`#586579`) for axis labels, metadata, and secondary captions.

### 2. Typography & Math Formatting

- **UI Font:** Clean geometric sans-serif (`Inter`, `Plus Jakarta Sans`, or system sans) with tight, legible spacing.
- **Data, Numbers & Inputs:** Use `JetBrains Mono` or `Fira Code` (with `tabular-nums`) for numerical values, metrics, coordinates, and live inputs.
- **Mathematical Polish:** Format variable names in italic serif (`Times New Roman` or `KaTeX` style) where appropriate to give labels and formulas an authentic algebraic feel.

### 3. Layout & Structural Components

- **Split-Pane Workspace Feel:** Organize content into clean, docked panels (e.g., an "Expression List" style left sidebar for controls, inputs, or navigation, paired with a wide interactive "Graph Paper" main stage).
- **Control groups** keep market shifts expanded initially. Show both magnitudes in the collapsed elasticity summary. Keep government policy visible and group graph preferences separately.
- **Chart keys** list demand then supply. Use slope arrows or distinct circle and square markers alongside color. Distinguish reference curves with dashes.
- **Precision** keeps up to three decimals for observed values and calibrated results. Group thousands and keep axis labels compact. Hypothetical monetary amounts use cents.
- **Graph tools** use the same zoom in, zoom out and home buttons in every mode. Home resets the view. Label actions that replace scenario settings separately.
- **Insights** sit below the chart. On phones, keep the graph above controls, shorten the tab labels and allow wide tables to scroll independently.
- **Accessibility** requires visible focus rings, text labels alongside color and reduced motion support. Use the darker blue #235FC0 for interactive text on light panels.

### 4. Borders, Depth & Motion

- **Flat & Crisp:** Avoid heavy drop shadows, glassmorphism, or dark-mode neon gradients. Rely on `1px solid #D1D5DB` hairline borders and subtle background shifts (`#F3F4F6`) for hierarchy.
- **Floating Toolbars:** Only use light, tight shadows (`0 2px 6px rgba(0,0,0,0.08)`) for floating zoom controls, tooltips, or dropdown popovers.
- **Snappy Micro-Interactions:** Keep transitions fast (`150ms ease-out`) so sliders, toggles, and hover states feel immediate and responsive.

### Simulation dialogs

Use header icons with accessible names at compact widths. Center native dialogs
on a dim backdrop. Use segmented format buttons, labeled checkboxes, a graph
preview with pixel dimensions for PNG, and a blue primary download or import
action. Keep cancellation visible and show validation errors inside the dialog.

### Economics Tutor

Dock the 350px panel to the right on wide screens. Below 1300px use an overlay capped at viewport width. Use panel and paper theme variables, blue actions, and labeled plain-text conversation turns. Keep the composer visible while history scrolls. Show pending and retry states in the conversation and place Undo beside the relevant change.

### Historical Analyst

Reuse the Tutor panel layout and keyboard behavior. Show the commodity, country and year above the log. Mark changes to year and estimates between turns. Keep calculated facts on separate lines and underline source links. Only Tutor offers Undo.
