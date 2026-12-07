# @pact-design/styles

**Framework-agnostic Style Dictionary v5 + Lightning CSS styling layer, Primer-style CSS token/theme files, scoped component stylesheets, and optional UnoCSS preset for Pact Design.**

---

## Overview

`@pact-design/styles` consumes the pure W3C DTCG 2025.10 JSON from [`@pact-design/tokens`](../tokens/README.md) and compiles web-ready outputs via **Style Dictionary v5** and **Lightning CSS** (internal `drafts.customMedia: true`):

- Atomic CSS token & theme files (`tokens/global.css`, `tokens/system.css`, `tokens/themes/light.css`, `tokens/themes/dark.css`, `tokens/component.css`, `tokens/index.css`)
- Theme `color-scheme`, shared `--pd-dir` RTL multiplier, reduced-motion overrides, and shared overlay keyframes (`theme.css`)
- Scoped `:where(.pd-reset)` (`reset.css`) and compiled `.pd-*` component stylesheets (`components.css`)
- All-in-one standard CSS bundles (`index.css`, `layered.css`)—no Lightning CSS or PostCSS required by consumers
- Optional UnoCSS preset (`uno/theme.js`, `uno/preset.js`, `uno/preset.d.ts`)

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

> **Using Tailwind CSS v4 (layered `@layer utilities`)?** Import `@pact-design/styles/css/layered` instead, which wraps all four sections in `@layer pact.tokens`, `@layer pact.theme`, `@layer pact.reset`, and `@layer pact.components`.

### 2. Granular Stylesheet Imports

Import individual token tiers, theme files, or layers when you want fine-grained control:

```css
@import '@pact-design/styles/css/tokens/global';
@import '@pact-design/styles/css/tokens/system';
@import '@pact-design/styles/css/tokens/themes/light';
@import '@pact-design/styles/css/tokens/themes/dark';
@import '@pact-design/styles/css/tokens/component';
/* Or combined tokens: @import '@pact-design/styles/css/tokens'; */

@import '@pact-design/styles/css/theme';
@import '@pact-design/styles/css/reset';
@import '@pact-design/styles/css/components';
```

### 3. Optional UnoCSS / Tailwind Preset (`./uno`)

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

Pass `pactPreset({ preflights: true })` when using UnoCSS **without** importing `@pact-design/styles/css` (or `@pact-design/styles/css/theme`) to inject theme `color-scheme` and `--pd-dir` rules via UnoCSS preflights.

---

## Package Structure & Exports

| Export | Subpath | Target | Description |
| :--- | :--- | :--- | :--- |
| `@pact-design/styles/css` | `./css` | `./build/css/index.css` | Default self-contained bundle (`@layer pact.tokens, pact.theme` + unlayered reset & components) |
| `@pact-design/styles/css/layered` | `./css/layered` | `./build/css/layered.css` | Fully layered bundle for Tailwind v4 / layer-native apps |
| `@pact-design/styles/css/tokens` | `./css/tokens` | `./build/css/tokens/index.css` | All `--pd-*` custom properties (global + system + light/dark themes + component) |
| `@pact-design/styles/css/tokens/global` | `./css/tokens/global` | `./build/css/tokens/global.css` | Global primitive `--pd-global-*` variables |
| `@pact-design/styles/css/tokens/system` | `./css/tokens/system` | `./build/css/tokens/system.css` | Non-themed semantic `--pd-system-*` variables |
| `@pact-design/styles/css/tokens/themes/light` | `./css/tokens/themes/light` | `./build/css/tokens/themes/light.css` | Light theme `--pd-system-*` variables |
| `@pact-design/styles/css/tokens/themes/dark` | `./css/tokens/themes/dark` | `./build/css/tokens/themes/dark.css` | Dark theme + `prefers-color-scheme: dark` overrides |
| `@pact-design/styles/css/tokens/component` | `./css/tokens/component` | `./build/css/tokens/component.css` | Component `--pd-component-*` variables |
| `@pact-design/styles/css/theme` | `./css/theme` | `./build/css/theme.css` | `color-scheme`, `--pd-dir`, reduced-motion, and shared keyframes |
| `@pact-design/styles/css/reset` | `./css/reset` | `./build/css/reset.css` | Scoped `.pd-reset` rules |
| `@pact-design/styles/css/components` | `./css/components` | `./build/css/components.css` | All compiled component stylesheets |
| `@pact-design/styles/uno` | `./uno` | `./build/uno/preset.js` (+ `theme.js`, `preset.d.ts`) | `pactPreset`, `pactTheme`, and `pactThemeCss` |

```txt
packages/styles/
├── src/
│   ├── css/
│   │   ├── theme.css          # Source Light/Dark color-scheme, --pd-dir, reduced-motion, keyframes
│   │   └── reset.css          # Scoped .pd-reset rules
│   ├── components/            # 28 semantic .pd-* component stylesheets + index.css barrel
│   └── uno/
│       ├── preset.ts          # UnoCSS theme & preset formatters
│       └── rules.ts           # Declarative token-path-to-UnoCSS slot rules
├── scripts/
│   ├── build.ts               # Style Dictionary v5 + Lightning CSS build runner
│   ├── sd.config.ts           # Light/Dark DTCG JSON loaders
│   ├── transforms/dtcg.ts     # Custom DTCG transforms (OKLCH, duration, typography)
│   └── formats/               # css.ts (Primer-style CSS splits) & custom-media.ts
├── test/
│   └── build-contract.test.js
└── build/                     # Generated CSS & UnoCSS preset (gitignored)
```

---

## Development

```bash
# Compile DTCG JSON -> CSS + UnoCSS preset and run contract tests
pnpm --filter @pact-design/styles build

# Typecheck
pnpm --filter @pact-design/styles typecheck
```
