<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./site/public/PD_Logo_text_dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./site/public/PD_Logo_text_light.png" />
    <img alt="Pact Design" src="./site/public/PD_Logo_text_light.png" width="320" />
  </picture>
</p>

<p align="center">
  <strong>A domain-neutral W3C DTCG design token system, framework-agnostic CSS styling layer, and accessible React component library engineered for dense, compact, and straightforward interfaces.</strong>
</p>

<p align="center">
  &nbsp;·&nbsp;
  <a href="./packages/tokens/README.md">@pact-design/tokens</a>
  &nbsp;·&nbsp;
  <a href="./packages/styles/README.md">@pact-design/styles</a>
  &nbsp;·&nbsp;
  <a href="./packages/core/README.md">@pact-design/core</a>
  &nbsp;·&nbsp;
  <a href="./packages/react/README.md">@pact-design/react</a>
</p>

---

## Project Status

Pact Design is actively developed as a `pnpm` monorepo with four publishable packages and an interactive documentation site. All packages build cleanly and are covered by automated DTCG contract, APCA/WCAG contrast, CSS build-contract, core state-machine, SSR, package-integrity, and Playwright + `axe-core` E2E tests.

| Package | Version | Status | Summary |
| :--- | :---: | :---: | :--- |
| [`@pact-design/tokens`](./packages/tokens/README.md) | `1.0.0` | Stable | Pure W3C DTCG 2025.10 JSON across 3 tiers (`global`, `system`, `component`) + isomorphic OKLCH & APCA/WCAG contrast utilities |
| [`@pact-design/styles`](./packages/styles/README.md) | `0.1.0` | Active | Style Dictionary v5 + Lightning CSS compiler emitting Primer-style CSS token/theme/density files, 30 component stylesheets, layered/unlayered bundles, and a UnoCSS preset |
| [`@pact-design/core`](./packages/core/README.md) | `0.1.0` | Active | Framework-agnostic state machines, DOM/focus/overlay/collection kernels, WAI-ARIA prop-getters, and facades over `@floating-ui/dom`, `@internationalized/date`, `@tanstack/table-core`, and `@tanstack/virtual-core` |
| [`@pact-design/react`](./packages/react/README.md) | `0.1.0` | Active | 37 accessible React UI components powered by `@pact-design/core`, responsive breakpoint hooks, and zero-config static CSS |
| [`pact-site`](./site) | `0.1.0` | Private | Interactive landing page, 10 foundation specs, 37 component MDX guides with live demos, and Token & Component Playgrounds |

---

## Design Philosophy

- **Dense & Compact**: Engineered around compact sizing and tight spatial rhythm (`24px`–`40px` control heights with an opt-in `compact` density mode, tight `2px`–`8px` radii) to maximize information visibility in data-heavy workspaces, tables, and multi-pane layouts.
- **Straightforward & Functional**: Every token and component serves a clear structural or interactive purpose. Motion is strictly functional (`0ms`–`200ms` with linear and crisp easing curves—no bouncy spring overshoot or decorative flourishes).
- **Domain-Neutral**: Built as a general-purpose foundation that adapts cleanly to any professional web application without domain-specific coupling.
- **Accessible by Default**: Combines **APCA** perceptual text contrast and **WCAG 2.x SC 1.4.11** non-text control-boundary contrast verification across Light and Dark themes with **`@pact-design/core`** keyboard navigation, focus management, and WAI-ARIA compliance verified by Playwright and `axe-core`.

---

## Key Features

### W3C DTCG 2025.10 Token System (`@pact-design/tokens`)
- **Static W3C DTCG 2025.10 JSON SSOT (`src/`)**: Pure, design-tool-interoperable JSON files across 10 foundation categories (`color`, `typography`, `spacing`, `sizing`, `layout`, `radius`, `border`, `elevation`, `opacity`, `motion`) and core DTCG `$type` schemas (`color`, `dimension`, `duration`, `fontFamily`, `fontWeight`, `number`, `strokeStyle`, `cubicBezier`, `typography`, `shadow`)—validated offline via `Ajv` against the official DTCG 2025.10 Format Schema (`schemas/dtcg-2025.10-format.json`) and linted with `@eslint/json`.
- **Strict 3-Tier Token Architecture**:
  - **`global`**: 13 perceptually uniform **OKLCH** color palettes (`gray`, `coolGray`, and `warmGray` `50`–`1200`; 10 chromatic hues `100`–`1200`, step `600` anchored at `L = 0.55`, 100% sRGB in-gamut), scrims, shadow alphas, modular spacing/sizing/layout/radius/border/elevation/opacity/motion scales, and typography primitives.
  - **`system`**: Semantic and theme-aware tokens split into base `*.json`, symmetric `*.light.json` / `*.dark.json` theme files, and symmetric `*.comfortable.json` / `*.compact.json` density files (surfaces, foregrounds, borders, overlay scrims, dynamic `color-mix()` focus halos, semantic roles, control and row sizes, elevation, typography, and layout breakpoints).
  - **`component`**: 17 theme-agnostic component token modules (`alert`, `badge`, `button`, `checkbox`, `chip`, `disclosure`, `field`, `modal`, `panel`, `popover`, `radio`, `slider`, `switch`, `tab`, `table`, `toast`, `tooltip`) referencing `pd.system.*` exclusively.
- **Automated Schema, Contract & APCA/WCAG Contrast Gates**: Validates DTCG 2025.10 schema conformance, alias `$type` compatibility, strict 3-tier dependency flow, OKLCH ↔ Hex sync, Light/Dark parity, canonical formatting, and APCA/WCAG contrast directly against source JSON.
- **Precision Typography**: Pairs proportional sans-serif scales (`tabular-nums` ready) with dedicated monospace tokens (`system.font.mono.*`) for IDs, version strings, hashes, and numerical columns.

### Decoupled Web Styling Pipeline (`@pact-design/styles`)
- **Style Dictionary v5 + Lightning CSS**: Consumes `@pact-design/tokens` DTCG JSON and compiles readable, standard CSS with internal `@custom-media` resolution—consumers never need Lightning CSS or PostCSS.
- **Primer-Style Granular & All-in-One CSS Exports**:
  - Atomic CSS token & theme splits (`tokens/global`, `tokens/system`, `tokens/themes/light`, `tokens/themes/dark`, `tokens/densities/comfortable`, `tokens/densities/compact`, `tokens/component`, `tokens`)
  - Shared theme layer (`theme`: `color-scheme`, `--pd-dir` RTL multiplier, `prefers-reduced-motion`, overlay keyframes)
  - Scoped `:where(.pd-reset)` (`reset`) and 30 compiled `.pd-*` component stylesheets (`components`)
  - Theme and density scoping on any element (`data-theme="dark"`, `data-density="compact"`); nested subtrees re-resolve every alias, so the two can be mixed and nested freely
  - Self-contained default bundle (`./css`) and Tailwind v4–compatible fully layered bundle (`./css/layered`)
- **Optional UnoCSS Preset (`./uno`)**: Exposes `pactPreset`, `pactTheme`, and `pactThemeCss` generated directly from the token dictionary without locking components into utility CSS.

### Framework-Agnostic Behavior Core (`@pact-design/core`)
- **Zero-Framework State & Accessibility Layer**: Provides shared state stores (`createStore`), DOM/focus/roving-tabindex/overlay/collection kernels, inlined breakpoint utilities, and WAI-ARIA prop-getters usable across React, Vue, and vanilla TypeScript adapters.
- **Focused Specialized Engines**: Wraps `@floating-ui/dom` for floating positioning, `@internationalized/date` for locale-aware calendar math, `@tanstack/table-core` for table sorting/selection/sizing, and `@tanstack/virtual-core` for windowed list and table virtualization behind Pact facades.

### Accessible React Components & Hooks (`@pact-design/react`)
- **37 Core-Powered Components** with unified `variant`, `color`, and `emphasis` props (`neutral` default for `Button` and `Badge`), canonical DOM-aligned prop names (`disabled`, `onClick`, `value`/`onValueChange`, `open`/`onOpenChange`, `checked`/`onCheckedChange`, `pressed`/`onPressedChange`), subpath exports, and zero utility-CSS lock-in:
  - **Actions & Selection**: `Button`, `ToggleButton`, `Checkbox`, `Radio`, `Switch`, `Slider`
  - **Feedback & Status**: `Alert`, `Badge`, `Chip`, `Toast`, `Tooltip`
  - **Navigation & Layout**: `Breadcrumbs`, `Disclosure`, `DisclosureGroup`, `Pagination`, `Panel` (`PanelGroup`), `Separator`, `Tab` (`Tabs`), `Tree`
  - **Overlays & Menus**: `Menu`, `Modal`, `Popover`, `Sheet`
  - **Data Entry & Forms**: `Autocomplete`, `Calendar`, `ComboBox`, `DateField`, `DatePicker`, `Field`, `FileTrigger`, `Form`, `ListBox`, `SearchField`, `Select`, `TextField`
  - **Data Display & Performance**: `Table`, `Virtualizer`
- **Responsive Breakpoint Hooks (`./hooks`)**: `useMediaQuery`, `useBreakpoint`, `useCurrentBreakpoint`, and `breakpoints` / `containers` helpers re-exported from `@pact-design/core` (zero runtime token dependency).

---

## Repository Structure

```txt
Pact-Design/
├── packages/
│   ├── tokens/              # @pact-design/tokens — static W3C DTCG 2025.10 JSON & color/contrast utils
│   │   ├── src/             # Static W3C DTCG 2025.10 JSON SSOT (global/*, system/*, component/*)
│   │   ├── schemas/         # Vendored official W3C DTCG 2025.10 Format JSON Schema
│   │   ├── scripts/         # Canonical token JSON formatter (`format.js`)
│   │   ├── utils/           # Isomorphic color, APCA/WCAG contrast, token & string utilities
│   │   └── test/            # DTCG schema/contract (`token-contract.test.js`) & APCA/WCAG contrast tests
│   ├── styles/              # @pact-design/styles — Style Dictionary v5 + Lightning CSS compiler
│   │   ├── src/             # Theme/reset CSS, 30 component stylesheets & UnoCSS rules (uno/)
│   │   ├── scripts/         # Style Dictionary v5 formats/transforms & Lightning CSS build runner
│   │   ├── test/            # CSS token/theme/component & UnoCSS build-contract tests
│   │   └── build/           # Compiled CSS layers (css/tokens/*, css/{index,layered}.css) & UnoCSS (uno/)
│   ├── core/                # @pact-design/core — framework-agnostic kernel, utils & component cores
│   │   ├── src/             # kernel/, utils/ (breakpoints, pagination, badge), components/*
│   │   ├── scripts/         # TypeScript + Rolldown build (inlines breakpoints)
│   │   └── test/            # Kernel, utility & component-core unit tests
│   └── react/               # @pact-design/react — 37 core-powered React components & responsive hooks
│       ├── src/             # Accessible components, hooks, icons & prop utilities
│       ├── e2e/             # Playwright + axe-core real-browser accessibility tests
│       ├── scripts/         # TypeScript + Rolldown build (bundles default SVG icons & styles.css)
│       └── test/            # SSR, hook & package-integrity tests
├── site/                    # pact-site — Interactive Docs, Landing Page & Playgrounds
│   ├── content/             # MDX documentation rendered by pact-site
│   │   ├── spec/            # 10 foundation specification MDX documents
│   │   └── components/      # 37 component reference MDX documents
│   ├── src/                 # React 19 + Vite 8 + TanStack Router + UnoCSS + MDX
│   └── public/              # Static assets & Pact Design logos
└── docs/                    # Repository-level architecture & planning documents
    ├── roadmap.md           # Implementation milestones & roadmap
    └── repo-structure.md    # Monorepo architecture decision record
```

---

## Quick Start

```bash
# 1. Install workspace dependencies
pnpm install

# 2. Build all packages (tokens -> styles -> core -> react)
pnpm build:packages

# Or build individual packages
pnpm build:tokens            # Validate W3C DTCG 2025.10 schema, contracts & APCA/WCAG contrast tests
pnpm build:styles            # Compile CSS layers & UnoCSS preset & run contract tests
pnpm build:core              # Build framework-agnostic core kernel, utils & component cores
pnpm build:react             # Build React components, hooks & TypeScript declarations

# 3. Run automated test suites across all packages (builds packages first)
pnpm test
pnpm test:e2e                # Run Playwright + axe-core browser E2E suite in Chromium

# 4. Run TypeScript type checks and ESLint across the monorepo
pnpm typecheck
pnpm lint

# 5. Launch the Documentation & Playground site locally (http://localhost:5173)
pnpm site:dev

# 6. Build all packages and bundle the Documentation Site (site/dist)
pnpm build
```

---

## Consuming Pact Design

### React Components (`@pact-design/react`)

```bash
pnpm add @pact-design/react @pact-design/styles
```

```tsx
import '@pact-design/react/styles.css' // or '@pact-design/styles/css'
import { Button, Alert } from '@pact-design/react'
import { useBreakpoint } from '@pact-design/react/hooks'

export function Example() {
  const isCompact = !useBreakpoint('md')
  return (
    <Alert
      color="info"
      title="Ready"
      action={(
        <Button variant="solid" color="primary" size={isCompact ? 'sm' : 'md'}>
          Continue
        </Button>
      )}
    >
      Tokens and styles are loaded.
    </Alert>
  )
}
```

### Styles & UnoCSS (`@pact-design/styles`)

```bash
pnpm add @pact-design/styles
```

```css
/* Default self-contained bundle:
   @layer pact.tokens, pact.theme + unlayered :where(.pd-reset) and .pd-* components */
@import '@pact-design/styles/css';

/* For Tailwind CSS v4 or layer-native apps (wraps reset & components in @layer too): */
/* @import '@pact-design/styles/css/layered'; */

/* Or import granularly:
@import '@pact-design/styles/css/tokens';
@import '@pact-design/styles/css/theme';
@import '@pact-design/styles/css/reset';
@import '@pact-design/styles/css/components';
*/
```

```ts
// uno.config.ts
import { defineConfig, presetWind3 } from 'unocss'
import { pactPreset } from '@pact-design/styles/uno'

export default defineConfig({
  presets: [
    presetWind3(),
    // Pass { preflights: true } to inject color-scheme & --pd-dir when not importing @pact-design/styles/css
    pactPreset()
  ]
})
```

### Design Tokens & Utilities (`@pact-design/tokens`)

```bash
pnpm add @pact-design/tokens
```

```ts
import systemLayout from '@pact-design/tokens/system/layout.json' with { type: 'json' }
import lightColor from '@pact-design/tokens/system/color.light.json' with { type: 'json' }
import { colorValueToCss, oklchToRgb } from '@pact-design/tokens/utils/color.js'
import { calculateAPCA } from '@pact-design/tokens/utils/contrast.js'
```

---

## Documentation

- [**Documentation & Playground Site**](https://codesh85.github.io/Pact-UI/) — Interactive landing page, foundation specifications (Color, APCA contrast, Typography, Sizing, Spacing, Layout, Elevation, Motion, Design Token), 37 live component demos, and Token & Component Playgrounds.
- [**Design Token Architecture (`site/content/spec/design-token.mdx`)**](./site/content/spec/design-token.mdx) — Token tiers, naming conventions, theme and density modes, the `org.pact.*` extensions, and CSS variable output.
- [**Monorepo Architecture Decision (`docs/repo-structure.md`)**](./docs/repo-structure.md) — Multi-package workspace layout, dependency graph, and migration rationale.
- [**Improvement Roadmap (`docs/roadmap.md`)**](./docs/roadmap.md) — Completed phases and upcoming milestones.
