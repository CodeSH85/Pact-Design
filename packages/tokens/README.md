<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../site/public/PD_Logo_text_dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="../../site/public/PD_Logo_text_light.png" />
    <img alt="Pact Design" src="../../site/public/PD_Logo_text_light.png" width="260" />
  </picture>
</p>

<h1 align="center">@pact-design/tokens</h1>

<p align="center">
  <strong>Pure, platform-agnostic W3C DTCG 2025.10 design token JSON and isomorphic OKLCH & APCA/WCAG contrast utilities for Pact Design.</strong>
</p>

<p align="center">
  <code>v1.0.0 · Stable</code>
  &nbsp;·&nbsp;
  <a href="../../README.md">Monorepo README</a>
  &nbsp;·&nbsp;
  <a href="../styles/README.md">@pact-design/styles</a>
  &nbsp;·&nbsp;
  <a href="../react/README.md">@pact-design/react</a>
</p>

---

## Overview

`@pact-design/tokens` is the platform-agnostic token foundation of Pact Design. It authors 3-tier tokens (`global`, `system`, `component`) with centralized verb-first TypeScript builders (`src/builders/`), emits pure **W3C DTCG 2025.10** JSON files mirroring `src/` (splitting non-themed tokens into `<domain>.json` and themed leaves into `*.light.json` / `*.dark.json`), and enforces automated **APCA** and **WCAG** contrast checks directly against the emitted DTCG JSON on every build.

For compiled CSS custom properties, `@custom-media` breakpoints, component stylesheets, and the UnoCSS preset, see [`@pact-design/styles`](../styles/README.md).

---

## Key Features

- **Pure W3C DTCG 2025.10 Output**: Platform-agnostic JSON files using `$value`, `$type`, `$description`, and `$extensions` (including `org.pact.alpha` for dynamic `color-mix()` focus halos) with zero CSS- or framework-specific leakage.
- **Centralized TypeScript Token Builders (`src/builders/`)**: Compile-time path validation (`TokenPath`, `TypedTokenPath`), scoped reference builders (`createScopedRefBuilders<Tree>()`), and `createThemedToken(light, dark)` definitions across 10 foundation categories (`color`, `typography`, `spacing`, `sizing`, `layout`, `radius`, `border`, `elevation`, `opacity`, `motion`).
- **Perceptually Uniform OKLCH Palettes & Primer-Aligned Semantics**: 13 OKLCH color scales (`gray` `50`–`1200`; `coolGray`, `warmGray`, and 10 chromatic hues `100`–`1200` with step `600` anchored at `L = 0.55`, 100% within the sRGB gamut) mapped into opaque, property-first `pd.system.color.{bg, fg, border}.*` roles.
- **Split Base & Light/Dark Theme JSON**: Non-themed tokens emit to base `*.json` (`:root`), while themed tokens emit to symmetric `*.light.json` / `*.dark.json` pairs (`system/color`, `system/opacity`, `component/modal`) with verified 100% key and `$type` parity.
- **13 Scoped Component Token Modules**: Dedicated component tokens (`alert`, `badge`, `button`, `checkbox`, `disclosure`, `field`, `modal`, `popover`, `radio`, `switch`, `tab`, `table`, `toast`) referencing `system.*` semantics.
- **Typed Isomorphic Utilities (`./utils/*`)**: Runtime ESM modules with colocated `.d.ts` declarations for OKLCH/sRGB color conversion, APCA-W3 & WCAG 2.1 contrast calculation, DTCG token traversal, and theme helpers—usable in both Node and browsers.

---

## Installation

```bash
pnpm add @pact-design/tokens
```

---

## Package Exports

| Export | Target | Description |
| :--- | :--- | :--- |
| `@pact-design/tokens/global/*` | `./build/global/*` | Raw primitive DTCG JSON (`border.json`, `color.json`, `elevation.json`, `layout.json`, `motion.json`, `opacity.json`, `radius.json`, `sizing.json`, `spacing.json`, `typography.json`) |
| `@pact-design/tokens/system/*` | `./build/system/*` | Semantic DTCG JSON (`color.{json,light.json,dark.json}`, `opacity.{json,light.json,dark.json}`, `border.json`, `elevation.json`, `layout.json`, `motion.json`, `radius.json`, `sizing.json`, `spacing.json`, `typography.json`) |
| `@pact-design/tokens/component/*` | `./build/component/*` | Component-scoped DTCG JSON (`alert.json`, `badge.json`, `button.json`, `checkbox.json`, `disclosure.json`, `field.json`, `modal.{json,light.json,dark.json}`, `popover.json`, `radio.json`, `switch.json`, `tab.json`, `table.json`, `toast.json`) |
| `@pact-design/tokens/utils/*` | `./utils/*` | Typed isomorphic ESM utilities (`color`, `contrast`, `token`, `theme`, `helper` — each with colocated `.d.ts`) |

### Usage Examples

```ts
import systemLayout from '@pact-design/tokens/system/layout.json' with { type: 'json' }
import lightColor from '@pact-design/tokens/system/color.light.json' with { type: 'json' }
import { colorValueToCss, oklchToRgb } from '@pact-design/tokens/utils/color.js'
import { calculateAPCA } from '@pact-design/tokens/utils/contrast.js'
```

---

## Package Structure

```txt
packages/tokens/
├── src/
│   ├── builders/            # Typed DTCG token builders, scoped refs & shared presets
│   ├── global/              # 10 raw primitive modules (OKLCH palettes, scales, layout, motion, etc.)
│   ├── system/              # 10 semantic modules (property-first bg/fg/border colors, opacity, etc.)
│   ├── component/           # 13 scoped component token modules
│   └── index.ts             # Canonical token tree (`tokens.pd.*`)
├── scripts/
│   └── build.ts             # Splits base & themed leaves into pure W3C DTCG 2025.10 JSON
├── utils/                   # Typed isomorphic color, contrast, token, theme, and helper modules
├── test/
│   ├── build-contract.test.js   # DTCG structure, parity & alias validation
│   └── contrast.test.js         # Automated APCA & WCAG contrast checks (Light & Dark)
└── build/                   # Generated pure W3C DTCG JSON outputs (gitignored)
```

---

## Development

```bash
# Emit DTCG JSON and run build-contract + APCA/WCAG contrast tests
pnpm --filter @pact-design/tokens build

# Run tests only
pnpm --filter @pact-design/tokens test

# Typecheck
pnpm --filter @pact-design/tokens typecheck
```
