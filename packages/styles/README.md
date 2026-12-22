<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../site/public/PD_Logo_text_dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="../../site/public/PD_Logo_text_light.png" />
    <img alt="Pact Design" src="../../site/public/PD_Logo_text_light.png" width="260" />
  </picture>
</p>

<h1 align="center">@pact-design/styles</h1>

<p align="center">
  <strong>Framework-agnostic Style Dictionary v5 + Lightning CSS styling layer, CSS token/theme files, 30 component stylesheets, optional UnoCSS / Tailwind CSS v4 theme exports, and a build-time theme compiler for Pact Design.</strong>
</p>

<p align="center">
  <code>v0.1.0 · Active</code>
  &nbsp;·&nbsp;
  <a href="../../README.md">Monorepo README</a>
  &nbsp;·&nbsp;
  <a href="../tokens/README.md">@pact-design/tokens</a>
  &nbsp;·&nbsp;
  <a href="../core/README.md">@pact-design/core</a>
  &nbsp;·&nbsp;
  <a href="../react/README.md">@pact-design/react</a>
</p>

---

## Overview

`@pact-design/styles` consumes the pure W3C DTCG 2025.10 JSON from [`@pact-design/tokens`](../tokens/README.md) and compiles readable, standard CSS outputs via **Style Dictionary v5** and **Lightning CSS** (with internal `drafts.customMedia: true` and `minify: false`):

- **Primer-Style Atomic CSS Token & Theme Files**: `tokens/global.css`, `tokens/system.css`, `tokens/themes/light.css`, `tokens/themes/dark.css`, `tokens/densities/comfortable.css`, `tokens/densities/compact.css`, `tokens/component.css`, and `tokens/index.css` (including dynamic `color-mix()` focus halos and omitting compile-time breakpoints from `:root`).
- **Shared Theme & Accessibility Layer (`theme.css`)**: Light/Dark `color-scheme`, centralized `--pd-dir` RTL multiplier, `prefers-reduced-motion` overrides, and shared overlay keyframes.
- **Scoped Reset & 30 Component Stylesheets**: Zero-specificity `:where(.pd-reset)` (`reset.css`) and pre-compiled `.pd-*` component styles available as a single bundle (`components.css`) or per-component subpaths (`./css/components/*`), structured around unified `data-variant`, `data-color`, and `data-emphasis` attributes.
- **All-in-One Standard CSS Bundles (`index.css`, `layered.css`)**: Explicit upfront `@layer` order declarations and build-time `@custom-media` resolution so external consumers only need standard CSS without Lightning CSS or PostCSS setup.
- **Optional UnoCSS Preset & Theme (`./uno`, `./uno/theme`)**: Exposes `pactPreset`, `pactTheme`, `pactThemeCss`, and `pactTokensCss` derived directly from Style Dictionary's in-memory token set.
- **Optional Tailwind CSS v4 Theme (`./tailwind`)**: Emits static `@theme` breakpoints/containers and `@theme inline` CSS variable mappings from the same `UNO_SLOTS` source of truth.
- **Build-Time Theme Compiler (`./theme`, `./vite`, `pact-theme` CLI)**: Compiles a `PactThemeConfig` into CSS variables that override the default palette assignments, with the same contrast and hue-separation audit that the token tests use.

---

## Installation

```bash
pnpm add @pact-design/styles
```

---

## Usage

### 1. Self-Contained CSS (`./css`)

Import `@pact-design/styles/css` once in your application entrypoint:

```css
/* Includes @layer pact.tokens, pact.theme + unlayered :where(.pd-reset) and .pd-* components */
@import '@pact-design/styles/css';
```

Or in JavaScript/TypeScript:

```ts
import '@pact-design/styles/css'
```

- **`@layer pact.tokens`**: All `--pd-*` CSS custom properties for global, system, Light/Dark themes (with dynamic `color-mix()` focus halos), and component tokens.
- **`@layer pact.theme`**: Sets `color-scheme: light` / `dark`, shared `--pd-dir`, `prefers-reduced-motion`, and shared overlay keyframes.
- **`:where(.pd-reset)`** *(specificity `0,0,0`)*: Scoped reset neutralizing browser user-agent styles without polluting unclassed page elements.
- **`.pd-*` components** *(specificity `0,1,0` via `:where()`)*: Pre-compiled semantic component stylesheets kept **unlayered** in `./css` so unlayered consumer resets (`@unocss/reset/tailwind.css`, Tailwind v3 Preflight, Normalize.css) do not override component styles.

> **Using Tailwind CSS v4?** See [Tailwind CSS v4 Integration](#2-tailwind-css-v4-csslayered--tailwind) below.

### 2. Tailwind CSS v4 (`./css/layered` + `./tailwind`)

Import Tailwind CSS v4 alongside `@pact-design/styles/css/layered` (which declares `@layer pact.tokens, pact.theme, pact.reset, pact.components;`) and `@pact-design/styles/tailwind` (which maps Pact tokens into Tailwind v4 `@theme` and `@theme inline` namespaces):

```css
@import 'tailwindcss';
@import '@pact-design/styles/css/layered';
@import '@pact-design/styles/tailwind';
```

- **`@theme`**: Emits static `--breakpoint-*` and `--container-*` values required for media and container queries.
- **`@theme inline`**: Maps semantic colors (`--color-*`), spacing (`--spacing-*`), radii (`--radius-*`), shadows (`--shadow-*`), fonts (`--font-*`, `--text-*` with `--line-height`, `--letter-spacing`, and `--font-weight` modifiers), weights (`--font-weight-*`), leading (`--leading-*`), tracking (`--tracking-*`), and easing (`--ease-*`) directly to `var(--pd-*)` so runtime Light/Dark and density switches propagate automatically.
- **Border color namespace**: Semantic border colors are emitted under `--color-border-*` (e.g., `border-border-default`, `border-border-subtle`, `border-border-field`, `ring-border-focus`) so keys such as `field` and `primary-subtle` stay distinct from background colors (`bg-field`, `bg-primary-subtle`).

### 3. UnoCSS (`./uno` & `./uno/theme`)

```ts
// uno.config.ts
import { defineConfig, presetWind3 } from 'unocss'
import { pactPreset } from '@pact-design/styles/uno'

export default defineConfig({
  presets: [
    presetWind3(),
    pactPreset()
  ]
})
```

`pactPreset` supports an opt-in `preflights` option for projects that do not import `@pact-design/styles/css`:

| Option | Injected CSS | Typical Use Case |
| :--- | :--- | :--- |
| `false` / omitted *(default)* | None | App already imports `@pact-design/styles/css` or `@pact-design/styles/css/layered` |
| `true` or `'theme'` | `pactThemeCss` (`color-scheme`, `--pd-dir`, keyframes, reduced-motion) | App imports `@pact-design/styles/css/tokens` separately |
| `'tokens'` | `pactTokensCss` (all `--pd-*` token declarations) | Utility-only UnoCSS app managing theme rules separately |
| `'all'` | `pactTokensCss` + `pactThemeCss` | Utility-only UnoCSS app with zero manual CSS imports |

To consume only the `pactTheme` object (for custom UnoCSS setups or Tailwind CSS v3 `tailwind.config.ts` theme extension) without bundling `pactThemeCss` or `pactTokensCss`:

```ts
import { pactTheme } from '@pact-design/styles/uno/theme'
```

### 4. Granular & Per-Component Stylesheet Imports

Import individual token tiers, theme layers, or specific component stylesheets when you want fine-grained bundle control:

```css
@import '@pact-design/styles/css/tokens/global';
@import '@pact-design/styles/css/tokens/system';
@import '@pact-design/styles/css/tokens/themes/light';
@import '@pact-design/styles/css/tokens/themes/dark';
@import '@pact-design/styles/css/tokens/densities/comfortable';
@import '@pact-design/styles/css/tokens/densities/compact';
@import '@pact-design/styles/css/tokens/component';
/* Or combined tokens: @import '@pact-design/styles/css/tokens'; */

@import '@pact-design/styles/css/theme';
@import '@pact-design/styles/css/reset';

/* Either all 30 components: */
@import '@pact-design/styles/css/components';

/* Or individual compiled component stylesheets: */
@import '@pact-design/styles/css/components/button';
@import '@pact-design/styles/css/components/selection-control';
@import '@pact-design/styles/css/components/checkbox';
```

When importing per-component CSS files individually, include any shared base stylesheet used by that component family:

| Base Stylesheet | Required By |
| :--- | :--- |
| `selection-control.css` | `checkbox.css`, `radio.css`, `switch.css` |
| `field.css` | `form.css`, `select.css`, `slider.css`, `CheckboxGroup`, `RadioGroup`, `TextField`, `NumberField`, `SearchField`, `ComboBox`, `Autocomplete`, `DatePicker`, `TimeField`, `ColorField`, `FileTrigger` |
| `collection.css` | `menu.css`, `tree.css`, `ListBox`, `Select`, `ComboBox`, `Autocomplete` |
| `popover.css` | `menu.css`, `select.css`, `ComboBox`, `Autocomplete`, `DatePicker` |
| `dialog.css` | `modal.css`, `sheet.css` |

### 5. Custom Themes (`./theme`, `./vite`, `pact-theme`)

A theme config chooses which palette each semantic role uses (`primary`, `secondary`, `info`, `success`, `warning`, `danger`, `neutral`). The compiler resolves the tokens, runs the contrast audit, and emits CSS variables for the global, system, light and dark tiers. Import the result after `@pact-design/styles/css`.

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

| Field | Description |
| :--- | :--- |
| `colors` | Per-role palette. A built-in scale name (`blue`, `coolGray`, …), a custom chromatic scale (`{ steps: { 100 … 1300 } }`), a custom neutral scale (`{ steps: { 50 … 1300 } }`), or a tinted neutral (`{ tintHue, chromaScale? }`) |
| `overrides` | Token trees merged into the `global`, `system`, `light`, `dark` or `component` tier |
| `scope` | Selector the variables are scoped to, for several themes in one bundle (default `:root`) |
| `layered` | Wrap the output in `@layer pact.tokens` (default `false`) |
| `audit` | `error` (default) fails the build on contrast or hue issues, `warn` reports them, `off` skips the audit |

**CLI**

```bash
pnpm exec pact-theme build --config pact.theme.json --out src/styles/pact-theme.css
# Options: --scope <selector>, --layered / --no-layered, --audit <error|warn|off>
```

**Vite plugin**

```ts
// vite.config.ts
import { defineConfig } from 'vite'
import { pactThemePlugin } from '@pact-design/styles/vite'

export default defineConfig({
  plugins: [
    // configPath is watched in dev; use `config` for one inline theme or `themes` for several
    pactThemePlugin({ configPath: './pact.theme.json' })
  ]
})
```

```ts
// main.ts
import '@pact-design/styles/css'
import 'virtual:pact-theme.css'
```

**Node API**

```ts
import { compileTheme } from '@pact-design/styles/theme'

const { css, audit } = await compileTheme({ colors: { primary: 'blue' }, audit: 'warn' })
```

---

## Package Exports

| Export | Subpath | Target | Description |
| :--- | :--- | :--- | :--- |
| `@pact-design/styles/css` | `./css` | `./build/css/index.css` | Default self-contained bundle (`@layer pact.tokens, pact.theme` + unlayered reset & components) |
| `@pact-design/styles/css/layered` | `./css/layered` | `./build/css/layered.css` | Fully layered bundle for Tailwind v4 / layer-native apps |
| `@pact-design/styles/css/tokens` | `./css/tokens` | `./build/css/tokens/index.css` | All `--pd-*` custom properties (global + system + light/dark themes + component) |
| `@pact-design/styles/css/tokens/global` | `./css/tokens/global` | `./build/css/tokens/global.css` | Global primitive `--pd-global-*` variables |
| `@pact-design/styles/css/tokens/system` | `./css/tokens/system` | `./build/css/tokens/system.css` | Non-themed semantic `--pd-system-*` variables |
| `@pact-design/styles/css/tokens/themes/light` | `./css/tokens/themes/light` | `./build/css/tokens/themes/light.css` | Light theme `--pd-system-*` & themed `--pd-component-*` variables |
| `@pact-design/styles/css/tokens/themes/dark` | `./css/tokens/themes/dark` | `./build/css/tokens/themes/dark.css` | Dark theme + `prefers-color-scheme: dark` overrides |
| `@pact-design/styles/css/tokens/densities/comfortable` | `./css/tokens/densities/comfortable` | `./build/css/tokens/densities/comfortable.css` | Default density control sizes on `:root` and `[data-density="comfortable"]` |
| `@pact-design/styles/css/tokens/densities/compact` | `./css/tokens/densities/compact` | `./build/css/tokens/densities/compact.css` | `[data-density="compact"]` overrides; import after comfortable |
| `@pact-design/styles/css/tokens/component` | `./css/tokens/component` | `./build/css/tokens/component.css` | Non-themed component `--pd-component-*` variables |
| `@pact-design/styles/css/theme` | `./css/theme` | `./build/css/theme.css` | `color-scheme`, `--pd-dir`, reduced-motion, and shared keyframes |
| `@pact-design/styles/css/reset` | `./css/reset` | `./build/css/reset.css` | Scoped `:where(.pd-reset)` rules |
| `@pact-design/styles/css/components` | `./css/components` | `./build/css/components.css` | All 30 compiled component stylesheets |
| `@pact-design/styles/css/components/*` | `./css/components/*` / `./css/components/*.css` | `./build/css/components/*.css` | Individual pre-compiled component stylesheets |
| `@pact-design/styles/uno` | `./uno` | `./build/uno/preset.js` (+ `preset.d.ts`) | `pactPreset`, `pactTheme`, `pactThemeCss`, and `pactTokensCss` |
| `@pact-design/styles/uno/theme` | `./uno/theme` | `./build/uno/theme.js` (+ `theme.d.ts`) | Pure `pactTheme` object without embedded CSS strings |
| `@pact-design/styles/tailwind` | `./tailwind` | `./build/tailwind/theme.css` | Tailwind CSS v4 `@theme` and `@theme inline` declarations |
| `@pact-design/styles/theme` | `./theme` | `./build/lib/theme/index.js` (+ `.d.ts`) | `compileTheme`, `resolveThemeTokens`, and `PactThemeConfig` types |
| `@pact-design/styles/vite` | `./vite` | `./build/lib/vite/index.js` (+ `.d.ts`) | `pactThemePlugin` (virtual module `virtual:pact-theme.css`) |
| `pact-theme` *(bin)* | — | `./build/lib/cli/pact-theme.js` | Theme compiler CLI |

---

## Package Structure

```txt
packages/styles/
├── src/
│   ├── css/
│   │   ├── theme.css          # Source Light/Dark color-scheme, --pd-dir, reduced-motion, keyframes
│   │   └── reset.css          # Scoped .pd-reset rules
│   ├── components/            # 30 semantic .pd-* component stylesheets + index.css barrel
│   ├── theme/
│   │   ├── compile.ts         # compileTheme & buildTokensFromFiles (Style Dictionary → CSS)
│   │   ├── resolve.ts         # PactThemeConfig → token files, contrast audit
│   │   └── types.ts           # PactThemeConfig & related types
│   ├── cli/
│   │   └── pact-theme.ts      # `pact-theme build` CLI
│   ├── vite/
│   │   └── index.ts           # pactThemePlugin (virtual:pact-theme.css)
│   ├── tailwind/
│   │   └── theme.ts           # Tailwind CSS v4 @theme / @theme inline formatter
│   ├── uno/
│   │   ├── preset.ts          # UnoCSS theme & preset formatters
│   │   └── rules.ts           # Declarative token-path-to-theme slot rules (SSOT)
│   └── env.d.ts               # Minimal Node.js builtin declarations for typecheck
├── scripts/
│   ├── build.ts               # Single-pass Lightning CSS & output runner; compiles src/ to build/lib
│   ├── expand-color-loops.ts  # Build-time @pd-each-color expansion for color × variant blocks
│   └── tokens.ts              # Style Dictionary v5 preprocessor, transforms, & CSS/Uno/Tailwind formats
├── test/
│   ├── build-contract.test.js # CSS token/theme/component, UnoCSS, & Tailwind contract tests
│   ├── expand-color-loops.test.js
│   └── theme-compiler.test.js # compileTheme, CLI & Vite plugin tests
└── build/                     # Generated CSS, UnoCSS preset, Tailwind theme & lib/ (gitignored)
```

---

## Development

### Color × variant blocks

Components whose `data-color` roles share the same structure write that structure once with `@pd-each-color`. The build expands it before Lightning CSS runs, so the compiled CSS contains only flat, plain rules: there are no private `--_*` variables.

```css
.pd-badge {
  @pd-each-color primary, secondary, info, success, warning, danger {
    &:where([data-color="__color__"]) {
      background-color: var(--pd-system-color-bg-__color__-solid);
      color: var(--pd-system-color-fg-__color__-on-solid);
    }
  }
}
```

The body is repeated once per listed color, and every `__color__` is replaced with that color's name. A role that needs a different selector, such as the default role that also matches `:not([data-color])`, is written by hand outside the loop. The contract test checks that each colored component covers its full role list.

### No literal values

Every length, duration and color in `src/components/*.css` comes from a token. A value derived from other tokens is written as `calc()` over them, as with the slider track that centers itself on the thumb. Zero is always allowed. Any other literal needs a reason on the same line, and the contract test fails otherwise:

```css
width: 1px; /* literal: visually-hidden */
```

Unitless values such as `line-height: 1`, `scale: 1.08` and `z-index: 1` are not checked: they are ratios or local stacking, not design decisions a token would name.

### Commands

```bash
# Compile DTCG JSON -> CSS, UnoCSS preset & theme compiler, then run tests
pnpm --filter @pact-design/styles build

# Run tests only
pnpm --filter @pact-design/styles test

# Typecheck
pnpm --filter @pact-design/styles typecheck
```
