# Pact Design — Core Philosophy & Roadmap

This document tracks the core design principles, completed milestones, and upcoming roadmap items for **Pact Design**, a domain-neutral design system engineered for data-intensive applications.

---

## 1. Core Design Philosophy

Pact Design is a **domain-neutral** design system engineered around a **dense, compact, and straightforward** design ethos. It avoids domain-specific jargon and decorative visual flourishes so it can power any complex productivity, enterprise, or data-heavy web application:

1. **Dense & Compact Layout**: Maximize information density across data grids, tree views, forms, and multi-pane docking workspaces by minimizing unnecessary whitespace and providing fine-grained compact scales (`pd.system.spacing.none: 0px`, `3xs: 1px`, `2xs: 2px`, `pd.system.size.control.xs: 24px`–`sm: 28px`).
2. **Straightforward & Unornamented**: Eliminate superfluous decoration and bouncy animations. Motion is strictly functional (`0ms`–`200ms`, linear and crisp ease curves without spring overshoot).
3. **Precision & Scannability**: Ensure identifiers, version strings, hashes, and numerical columns align vertically and remain unambiguously legible (`pd.system.font.mono.*` and `.tabular-nums`).
4. **Controlled Visual Hierarchy**: Use neutral luminance steps (`base` → `layer-1` → `layer-2` → `elevated`) so chromatic color is reserved strictly for meaningful semantic status and interactive actions.
5. **Perceptual Accessibility (APCA & WCAG 2.1 AA)**: Guarantee perceptual contrast compliance (`APCA |Lc|`) alongside WCAG 2.1 AA ratios across both Light and Dark themes.

---

## 2. Completed Phases

### Phase 1 — W3C DTCG 2025.10 Token Foundation & APCA Contrast Gates ✅ Completed

- [x] **Static W3C DTCG 2025.10 JSON SSOT (`packages/tokens/src/`)**: Standardized `$value`, `$type`, `$root`, and `$extensions` directly in static, design-tool-interoperable JSON files across 10 foundation domains, validated offline with `Ajv` against the vendored official DTCG 2025.10 Format Schema (`schemas/dtcg-2025.10-format.json`), linted with `@eslint/json`, and formatted via `scripts/format.js`.
- [x] **13 Perceptually Uniform OKLCH Color Palettes**: Authored 3 neutral scales (`gray`, `coolGray`, `warmGray`) plus 10 chromatic scales, 100% within the sRGB gamut. *(Extended to `50`–`1300` / `100`–`1300` in Phase 8.)*
- [x] **Isomorphic Utility Layer (`packages/tokens/utils/`)**: Consolidated OKLCH/sRGB color conversion (`color.js`), official APCA-W3 + WCAG 2.1 contrast math (`contrast.js`), DTCG traversal (`token.js`), and string helpers (`helper.js`).
- [x] **Automated Contrast & Contract Tests (`packages/tokens/test/`)**: Enforced `token-contract.test.js` (official DTCG 2025.10 JSON Schema, alias `$type` safety, strict 3-tier dependency flow, key hygiene, OKLCH/hex sync, canonical formatting, and 100% Light/Dark key parity) and `contrast.test.js` (APCA & WCAG gates across Light and Dark themes).

---

### Phase 2 — Semantic Scales, Compact Density, Elevation, Motion & Layout ✅ Completed

- [x] **Typography & Numeric Precision**: Established semantic font families (`sans`, `mono`), orthogonal weights, composite typography scales (`display`, `heading`, `body`, `label`, `caption`, `mono`), and `.tabular-nums` alignment.
- [x] **7 Semantic Role Tonal Scales & Runtime Palette Indirection**: Implemented `primary`, `secondary`, `success`, `danger`, `warning`, `info`, and `neutral` solid, vivid, subtle/muted/soft container, foreground text, and border stops backed by `pd.system.color.palette.{primary, secondary, info, success, warning, danger, neutral}.*` *(palette layer removed in Phase 8)* (`secondary` defaults to `cyan` and `warning` to bright `yellow` with dark ink, so every chromatic role stays at least 30° of hue apart).
- [x] **Surface Hierarchy, Focus Rings & Dynamic Focus Halos**: Refined `surface.{base, layer-1, layer-2, elevated, control, disabled, backdrop}`, unified border/focus geometry (`default`, `flush`, `inset`), and derived translucent focus halos via `org.pact.alpha` → `color-mix(in oklch, …)`.
- [x] **Dark-Mode Elevation, Z-Index, Functional Motion & Layout**: Added themed shadow alphas (`xs`–`xl`), focus halo shadows, z-index scale (`base`–`toast`), functional durations (`0ms`–`200ms`) and easing curves, plus viewport breakpoints (`sm`–`2xl`) and container widths (`xs`–`3xl`).

---

### Phase 3 — Component Token Tier ✅ Completed

- [x] **17 Scoped Component Token Modules (`packages/tokens/src/component/`)**: Authored theme-agnostic `alert`, `badge`, `button`, `checkbox`, `chip`, `disclosure`, `field`, `modal`, `panel`, `popover`, `radio`, `slider`, `switch`, `tab`, `table`, `toast`, and `tooltip` tokens referencing `pd.system.*` exclusively without hardcoding raw primitives or bypassing tiers.

---

### Phase 4 — Monorepo Architecture & Primer-Inspired Style Pipeline ✅ Completed

- [x] **Workspace Split (`packages/*` + `site/`)**: Migrated to a private `pnpm` monorepo separating `@pact-design/tokens`, `@pact-design/styles`, `@pact-design/react`, and `pact-site`.
- [x] **Pure W3C DTCG JSON Distribution (`@pact-design/tokens`)**: Publishes static, platform-agnostic DTCG 2025.10 JSON directly from `src/{global,system,component}/*.json` with symmetric `*.light.json` / `*.dark.json` theme files.
- [x] **Style Dictionary v5 + Lightning CSS Compiler (`@pact-design/styles`)**: Compiles DTCG JSON into readable, standard CSS—Primer-style atomic token/theme files (`tokens/*`), shared `theme.css` (`color-scheme`, `--pd-dir` RTL support, `prefers-reduced-motion`, keyframes), scoped `:where(.pd-reset)`, 30 compiled `.pd-*` component stylesheets, all-in-one `./css` and Tailwind v4–ready `./css/layered` bundles, and an optional `./uno` preset—with zero Lightning CSS or PostCSS requirement for consumers.

---

### Phase 5 — Accessible React Components & Documentation Site ✅ Completed

- [x] **37 Accessible UI Components (`@pact-design/react`)**: Shipped full accessible component suite (`Alert`, `Autocomplete`, `Badge`, `Breadcrumbs`, `Button`, `Calendar`, `Checkbox`, `Chip`, `ComboBox`, `DateField`, `DatePicker`, `Disclosure`, `DisclosureGroup`, `Field`, `FileTrigger`, `Form`, `ListBox`, `Menu`, `Modal`, `Pagination`, `Panel`/`PanelGroup`, `Popover`, `Radio`, `SearchField`, `Select`, `Separator`, `Sheet`, `Slider`, `Switch`, `Tab`/`Tabs`, `Table`, `TextField`, `Toast`, `ToggleButton`, `Tooltip`, `Tree`, `Virtualizer`) with unified `variant`, `color`, and `emphasis` props and zero utility-CSS lock-in.
- [x] **Responsive Breakpoint Hooks (`@pact-design/react/hooks`)**: Implemented `useMediaQuery`, `useBreakpoint`, `useCurrentBreakpoint`, and `breakpoints`/`containers` helpers derived from `@pact-design/tokens` and inlined at build time via Rolldown.
- [x] **Interactive Documentation & Playgrounds (`pact-site`)**: Built the landing page with interactive component showcase, 10 foundation specification pages, 37 component MDX guides with live demos, and Token & Component Playgrounds. *(Token Previewer later removed from the side navigation; still reachable at `/tokens`.)*

---

### Phase 6 — Framework-Agnostic Behavior Core (`@pact-design/core`) & Complete React Aria Replacement ✅ Completed

- [x] **Framework-Agnostic Core (`@pact-design/core`)**: Extracted state stores, DOM/focus/roving/overlay/collection kernels, build-time inlined breakpoint utilities, and WAI-ARIA prop-getters across all 33 interactive/headless components, encapsulating `@floating-ui/dom`, `@internationalized/date`, `@tanstack/table-core`, and `@tanstack/virtual-core`.
- [x] **Canonical React Prop API & Zero RAC Dependency**: Migrated all 37 components in `@pact-design/react` onto `@pact-design/core`, removed `react-aria-components` completely, and verified every wave with Playwright + `axe-core` real-browser accessibility tests.

---

### Phase 7 — Token Architecture Review ✅ Completed

- [x] **Scoped Theme Modes**: `data-theme` works on any element, not only `<html>`; aliases that reach a themed token are re-declared on every `[data-theme]` element so nested light/dark subtrees resolve correctly.
- [x] **Comfortable & Compact Density Modes**: `*.comfortable.json` / `*.compact.json` pairs for control heights, row heights and control padding, scoped with `data-density` the same way as themes. Compact stops at the 24px WCAG 2.2 SC 2.5.8 minimum target size.
- [x] **Contrast-Driven Color Roles**: Field and switch boundaries meet WCAG SC 1.4.11; `secondary` moved to cyan, `info` gained its own palette slot, and `warning` uses dark ink on yellow.
- [x] **Letter-Spacing in `em`**: An `org.pact.web` extension tells the CSS build to emit typography letter-spacing in `em` while the DTCG source stays in `rem`; heading tracking tightens with size on a named `0.01rem` grid.
- [x] **Value-Named Global Scales**: Global spacing, size and radius steps are named by their px value (`spacing.8`, `size.32`, `radius.4`); system tokens keep T-shirt names.
- [x] **Token-Only Component CSS**: Color × variant blocks are written once with the build-time `@pd-each-color` loop, and a contract test rejects literal lengths, durations and colors in component CSS.

---

### Phase 8 — Color Scales, Theme Compiler & React Provider ✅ Completed

- [x] **Unified Color Scales**: Chromatic scales use 13 steps (`100`–`1300`) and neutral scales 14 steps (`50`–`1300`). Semantic roles reference global scales directly; the `pd.system.color.palette.*` layer was removed.
- [x] **Shared Color Audit (`@pact-design/tokens/utils/audit.js`)**: `auditColorTokens` checks APCA/WCAG contrast and semantic hue separation across light and dark. The token tests and the theme compiler both use it.
- [x] **Build-Time Theme Compiler (`@pact-design/styles`)**: `compileTheme` (`./theme`), the `pact-theme` CLI, and `pactThemePlugin` (`./vite`) compile a `PactThemeConfig` (per-role built-in, custom or tinted scales, token overrides, optional scope selector) into CSS and fail on audit issues by default.
- [x] **Precompiled Site Themes**: The documentation site precompiles its brand themes with `pactThemePlugin`, switches them with `data-brand`, and lets visitors copy the matching `pact.theme.json`.
- [x] **`PactProvider` & Form Validation Context (`@pact-design/react`)**: `PactProvider` sets locale, overlay portal container and accessible labels; `Form` passes `validationErrors` to fields through `FormContext`; components forward refs.
- [x] **Documentation Rewrite**: Rewrote the foundation and component docs in plain language, simplified demo labels, and rebuilt the landing page with a BOM management example.

---

## 3. Future Roadmap

### Priority 1 — npm Publishing & Release Automation

- [ ] **Changesets & Coordinated Versioning**: Add `@changesets/cli` to manage semantic versioning and changelogs across `@pact-design/tokens`, `@pact-design/styles`, `@pact-design/core`, and `@pact-design/react`.
- [ ] **CI Release & Verification Pipeline**: Automate `pnpm build`, `pnpm test`, `pnpm typecheck`, `pnpm lint`, and provenance-backed npm publishing on release tags.

---

### Priority 2 — Extended Semantic Tokens for Data-Intensive Interfaces

Expand system-level tokens to cover specialized high-density UI patterns while staying strictly domain-neutral:

- [ ] **Data Visualization & Categorical Palette**: Define perceptually uniform, colorblind-safe categorical series (`pd.system.color.chart.series.01`–`08`) and sequential/diverging ramps calibrated against `surface.{base, layer-1}` in Light and Dark modes.
- [ ] **Diff & Comparison Semantics**: Add semantic tokens (`pd.system.color.diff.{added, modified, deleted, renamed}`) for side-by-side record comparisons, version diffs, and audit logs.
- [ ] **Split-Pane Resizer & Scrollbar Tokens**: Define compact scrollbar thumb/track tokens and split-pane sash/resizer hit-area and active highlight tokens for multi-pane docking workspaces.

---

### Priority 3 — Additional Components & Framework Adapters

- [ ] **Workbench & Layout Primitives (identified via BOM Dashboard)**:
  - [x] **`Panel` & `PanelGroup`** *(shipped in `@pact-design/react`)*: Resizable, collapsible multi-pane workspace shells with nested surface layering. Follow-up: **docking** (dragging panes between groups).
  - [ ] **`Card` & `StatCard`**: Structured surface containers and compact interactive KPI/telemetry tiles.
  - [ ] **`Toolbar`**: Accessible ARIA toolbar grouping search fields, filter controls, density toggles, and action buttons with arrow-key navigation.
  - [x] **`Chip`** *(shipped in `@pact-design/react`)*: Compact solid-fill inline status and removable filter chips (replaced site-local `StatusPill`). Follow-up: **`TagGroup`** for multi-select keyboard-navigated tag lists.
  - [ ] **`Chart`**: Theme-reactive data visualization primitives (`AreaChart`, `BarChart`, `DonutChart`, `Gauge`, styled `ChartTooltip` & `ChartLegend`) bound directly to Pact semantic and categorical chart tokens.
  - [ ] **`Meter` & `ProgressBar`**: Compact linear/radial gauges for risk indices, inventory thresholds, and completion ratios.
  - [ ] **`DescriptionList` (`KeyValueList`) & `CopyButton`**: Dense key-value metadata grids and one-click monospace copy controls for inspector panels.
- [ ] **Additional Enterprise React Primitives**: Expand `@pact-design/react` with `CommandPalette`, `DateRangePicker`, `NumberField`, and `Spinner`.
- [ ] **Vue Component Library (`@pact-design/vue`)**: Scaffold `packages/vue/` consuming `@pact-design/core` and `@pact-design/styles` to bring Pact Design's dense UI primitives to Vue applications.

---

### Priority 4 — Documentation, Testing & Playground DX

- [ ] **Visual Regression Testing**: Add automated screenshot/visual regression checks across Light, Dark, and RTL modes for component states.
- [ ] **Playground Enhancements**: Add reverse token lookup by CSS variable or OKLCH/hex value, an interactive APCA contrast matrix across surface and foreground pairs, and an in-browser editor for custom theme configs (the site currently exports `pact.theme.json` only for its preset themes).
