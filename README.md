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
| [`@pact-design/styles`](./packages/styles/README.md) | `0.1.0` | Active | Style Dictionary v5 + Lightning CSS compiler emitting CSS token/theme/density files, 30 component stylesheets, layered/unlayered bundles, UnoCSS and Tailwind v4 theme exports, and a build-time theme compiler (`pact-theme` CLI and Vite plugin) |
| [`@pact-design/core`](./packages/core/README.md) | `0.1.0` | Active | Framework-agnostic state machines, DOM/focus/overlay/collection kernels, WAI-ARIA prop-getters, and facades over `@floating-ui/dom`, `@internationalized/date`, `@tanstack/table-core`, and `@tanstack/virtual-core` |
| [`@pact-design/react`](./packages/react/README.md) | `0.1.0` | Active | 37 accessible React UI components powered by `@pact-design/core`, `PactProvider` for locale, portal and message configuration, responsive breakpoint hooks, and static CSS |
| [`pact-site`](./site) | `0.1.0` | Private | Landing page with a BOM management example, 10 foundation docs, 37 component docs with live demos, a component playground, a token previewer, and a theme switcher using precompiled themes |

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
  - **`global`**: 13 **OKLCH** color palettes (`gray`, `coolGray`, and `warmGray` with 14 steps `50`–`1300`; 10 chromatic hues with 13 steps `100`–`1300`, all within the sRGB gamut), scrims, shadow alphas, modular spacing/sizing/layout/radius/border/elevation/opacity/motion scales, and typography primitives.
  - **`system`**: Semantic and theme-aware tokens split into base `*.json`, symmetric `*.light.json` / `*.dark.json` theme files, and symmetric `*.comfortable.json` / `*.compact.json` density files (surfaces, foregrounds, borders, overlay scrims, dynamic `color-mix()` focus halos, semantic roles, control and row sizes, elevation, typography, and layout breakpoints).
  - **`component`**: 17 theme-agnostic component token modules (`alert`, `badge`, `button`, `checkbox`, `chip`, `disclosure`, `field`, `modal`, `panel`, `popover`, `radio`, `slider`, `switch`, `tab`, `table`, `toast`, `tooltip`) referencing `pd.system.*` exclusively.
  - Semantic roles reference global palettes directly; there is no intermediate palette layer.
- **Automated Schema, Contract & APCA/WCAG Contrast Gates**: Validates DTCG 2025.10 schema conformance, alias `$type` compatibility, strict 3-tier dependency flow, OKLCH ↔ Hex sync, Light/Dark parity, canonical formatting, and APCA/WCAG contrast directly against source JSON. The same contrast and hue-separation audit (`utils/audit.js`) runs when a custom theme is compiled.
- **Precision Typography**: Pairs proportional sans-serif scales (`tabular-nums` ready) with dedicated monospace tokens (`system.font.mono.*`) for IDs, version strings, hashes, and numerical columns.

### Decoupled Web Styling Pipeline (`@pact-design/styles`)
- **Style Dictionary v5 + Lightning CSS**: Consumes `@pact-design/tokens` DTCG JSON and compiles readable, standard CSS with internal `@custom-media` resolution—consumers never need Lightning CSS or PostCSS.
- **Primer-Style Granular & All-in-One CSS Exports**:
  - Atomic CSS token & theme splits (`tokens/global`, `tokens/system`, `tokens/themes/light`, `tokens/themes/dark`, `tokens/densities/comfortable`, `tokens/densities/compact`, `tokens/component`, `tokens`)
  - Shared theme layer (`theme`: `color-scheme`, `--pd-dir` RTL multiplier, `prefers-reduced-motion`, overlay keyframes)
  - Scoped `:where(.pd-reset)` (`reset`) and 30 compiled `.pd-*` component stylesheets (`components`)
  - Theme and density scoping on any element (`data-theme="dark"`, `data-density="compact"`); nested subtrees re-resolve every alias, so the two can be mixed and nested freely
  - Self-contained default bundle (`./css`) and Tailwind v4–compatible fully layered bundle (`./css/layered`)
- **Optional UnoCSS Preset (`./uno`) & Tailwind v4 Theme (`./tailwind`)**: Exposes `pactPreset`, `pactTheme`, `pactThemeCss`, and a Tailwind v4 `@theme` file generated from the token dictionary, without locking components into utility CSS.
- **Build-Time Theme Compiler (`./theme`, `./vite`, `pact-theme` CLI)**: Compiles a `PactThemeConfig` (choose a built-in palette for each semantic role, add a custom or tinted scale, or override individual tokens) into CSS variables, optionally scoped to a selector such as `[data-brand="ocean"]`. Compilation fails when the result does not pass the contrast audit, unless `audit` is set to `warn` or `off`.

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
- **`PactProvider` (`./provider`)**: Sets `locale`, the overlay `portalContainer`, and the built-in accessible labels (`messages`) for every component below it. Providers can be nested; inner values override outer ones.
- **Form Validation Context**: `Form` passes `validationErrors` to `TextField`, `SearchField`, `Select`, `ComboBox`, `Checkbox`, `Radio`, `DateField`, and `DatePicker` through `FormContext`.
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
│   │   ├── utils/           # Isomorphic color, APCA/WCAG contrast, color audit, token & string utilities
│   │   └── test/            # DTCG schema/contract, APCA/WCAG contrast & `org.pact.web` extension tests
│   ├── styles/              # @pact-design/styles — Style Dictionary v5 + Lightning CSS compiler
│   │   ├── src/             # Theme/reset CSS, 30 component stylesheets, UnoCSS & Tailwind formatters,
│   │   │                    # theme compiler (theme/), `pact-theme` CLI (cli/) & Vite plugin (vite/)
│   │   ├── scripts/         # Style Dictionary v5 formats/transforms & Lightning CSS build runner
│   │   ├── test/            # CSS build-contract, color-loop & theme-compiler tests
│   │   └── build/           # Compiled CSS, UnoCSS preset, Tailwind theme & theme compiler (lib/)
│   ├── core/                # @pact-design/core — framework-agnostic kernel, utils & component cores
│   │   ├── src/             # kernel/, utils/ (breakpoints, pagination, badge), components/*
│   │   ├── scripts/         # TypeScript + Rolldown build (inlines breakpoints)
│   │   └── test/            # Kernel, utility & component-core unit tests
│   └── react/               # @pact-design/react — 37 core-powered React components & responsive hooks
│       ├── src/             # Accessible components, hooks, PactProvider, icons & prop utilities
│       ├── e2e/             # Playwright + axe-core real-browser accessibility tests
│       ├── scripts/         # TypeScript + Rolldown build (bundles default SVG icons & styles.css)
│       └── test/            # SSR, hook & package-integrity tests
├── site/                    # pact-site — Documentation site & landing page
│   ├── content/             # MDX documentation (Traditional Chinese)
│   │   ├── spec/            # Introduction, principles & 8 foundation documents
│   │   └── components/      # 37 component documents
│   ├── src/                 # React 19 + Vite 8 + TanStack Router + UnoCSS + MDX
│   │   ├── components/      # landing/ (incl. BOM example), demos/, playground/, tokens/, layout/, mdx/
│   │   └── config/          # Navigation & precompiled demo themes
│   ├── plugins/             # Shiki code highlighting & search index Vite plugins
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

### Custom Themes (`@pact-design/styles/theme`)

```json
// pact.theme.json
{
  "name": "ocean",
  "scope": "[data-brand=\"ocean\"]",
  "colors": {
    "primary": "blue",
    "secondary": "purple",
    "neutral": { "tintHue": 250 }
  }
}
```

```bash
pnpm exec pact-theme build --config pact.theme.json --out src/styles/pact-theme.css
```

Or compile it inside Vite and import the virtual module:

```ts
// vite.config.ts
import { pactThemePlugin } from '@pact-design/styles/vite'

export default defineConfig({
  plugins: [pactThemePlugin({ configPath: './pact.theme.json' })]
})

// main.ts
import 'virtual:pact-theme.css'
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

- [**Documentation Site**](https://codesh85.github.io/Pact-UI/) — Landing page, introduction and principles, foundation docs (Color, Typography, Spacing, Sizing, Layout, Elevation, Motion, Design Token), 37 component docs with live demos, and the component playground.
- [**Design Token (`site/content/spec/design-token.mdx`)**](./site/content/spec/design-token.mdx) — Token tiers, the DTCG JSON format, light and dark themes, theme customization, and package imports.
- [**Monorepo Architecture Decision (`docs/repo-structure.md`)**](./docs/repo-structure.md) — Multi-package workspace layout, dependency graph, and migration rationale.
- [**Improvement Roadmap (`docs/roadmap.md`)**](./docs/roadmap.md) — Completed phases and upcoming milestones.
