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
  <a href="../core/README.md">@pact-design/core</a>
  &nbsp;·&nbsp;
  <a href="../react/README.md">@pact-design/react</a>
</p>

---

## Overview

`@pact-design/tokens` is the platform-agnostic token foundation of Pact Design. Static **W3C DTCG 2025.10** JSON files in `src/{global,system,component}/` serve directly as the single source of truth—with no build-time DSL—making tokens directly interoperable with design tools such as Figma and Sketch. Every file is validated against the official W3C DTCG 2025.10 JSON Schema, ESLint JSON rules, strict 3-tier dependency contracts, and automated **APCA** and **WCAG** contrast audits.

For compiled CSS custom properties, `@custom-media` breakpoints, component stylesheets, and the UnoCSS preset, see [`@pact-design/styles`](../styles/README.md).

---

## Key Features

- **Static W3C DTCG 2025.10 JSON as SSOT**: Platform-agnostic JSON files in `src/{global,system,component}/` using `$value`, `$type`, `$root`, and `org.pact.*` `$extensions` (`org.pact.alpha` for dynamic `color-mix()` focus halos, `org.pact.web` for emitting letter-spacing in `em`) with zero CSS- or framework-specific leakage.
- **Official Schema & Contract Validation**: Every token file is validated offline via `Ajv` against the vendored W3C DTCG 2025.10 Format Schema (`schemas/dtcg-2025.10-format.json`), linted with `@eslint/json`, and verified by `test/token-contract.test.js` for alias `$type` safety, strict unidirectional 3-tier references (`global` → `system` → `component`), OKLCH ↔ Hex sync, key naming hygiene, and canonical formatting.
- **OKLCH Palettes & Semantic Color Roles**: 13 OKLCH color scales (`gray`, `coolGray`, and `warmGray` with 14 steps `50`–`1300`; 10 chromatic hues with 13 steps `100`–`1300`, all within the sRGB gamut). Property-first `pd.system.color.{bg, fg, border}.*` roles reference these scales directly; there is no intermediate palette layer.
- **Split Base & Light/Dark Theme JSON**: Non-themed tokens live in base `*.json` (`:root`), while themed tokens live in symmetric `*.light.json` / `*.dark.json` pairs (`system/color`, `system/opacity`) with verified 100% key and `$type` parity. Density works the same way: `*.comfortable.json` / `*.compact.json` pairs (`system/sizing`, `system/spacing`) hold the control heights, row heights and control padding that the compact mode shrinks.
- **17 Scoped Component Token Modules**: Dedicated, theme-agnostic component tokens (`alert`, `badge`, `button`, `checkbox`, `chip`, `disclosure`, `field`, `modal`, `panel`, `popover`, `radio`, `slider`, `switch`, `tab`, `table`, `toast`, `tooltip`) referencing `pd.system.*` exclusively.
- **Typed Isomorphic Utilities (`./utils/*`)**: Runtime ESM modules with colocated `.d.ts` declarations for OKLCH/sRGB color conversion, APCA-W3 & WCAG 2.1 contrast calculation, the color token audit (`auditColorTokens`: contrast and semantic hue separation across light and dark), DTCG token traversal, and string helpers—usable in both Node and browsers. `@pact-design/styles` uses the audit when compiling custom themes.

---

## Installation

```bash
pnpm add @pact-design/tokens
```

---

## Package Exports

| Export | Target | Description |
| :--- | :--- | :--- |
| `@pact-design/tokens/global/*` | `./src/global/*` | Raw primitive DTCG JSON (`border.json`, `color.json`, `elevation.json`, `layout.json`, `motion.json`, `opacity.json`, `radius.json`, `sizing.json`, `spacing.json`, `typography.json`) |
| `@pact-design/tokens/system/*` | `./src/system/*` | Semantic DTCG JSON (`color.{json,light.json,dark.json}`, `opacity.{json,light.json,dark.json}`, `border.json`, `elevation.json`, `layout.json`, `motion.json`, `radius.json`, `sizing.{json,comfortable.json,compact.json}`, `spacing.{json,comfortable.json,compact.json}`, `typography.json`) |
| `@pact-design/tokens/component/*` | `./src/component/*` | Component-scoped DTCG JSON (`alert.json`, `badge.json`, `button.json`, `checkbox.json`, `chip.json`, `disclosure.json`, `field.json`, `modal.json`, `panel.json`, `popover.json`, `radio.json`, `slider.json`, `switch.json`, `tab.json`, `table.json`, `toast.json`, `tooltip.json`) |
| `@pact-design/tokens/utils/*` | `./utils/*` | Typed isomorphic ESM utilities (`color`, `contrast`, `audit`, `token`, `helper` — each with colocated `.d.ts`) |

### Usage Examples

```ts
import systemLayout from '@pact-design/tokens/system/layout.json' with { type: 'json' }
import lightColor from '@pact-design/tokens/system/color.light.json' with { type: 'json' }
import { colorValueToCss, oklchToRgb } from '@pact-design/tokens/utils/color.js'
import { calculateAPCA } from '@pact-design/tokens/utils/contrast.js'
import { auditColorTokens } from '@pact-design/tokens/utils/audit.js'
```

---

## Package Structure

```txt
packages/tokens/
├── src/                     # Static W3C DTCG 2025.10 JSON single source of truth
│   ├── global/              # 10 raw primitive JSON files (OKLCH palettes, scales, layout, motion, etc.)
│   ├── system/              # 10 semantic domains + *.light/*.dark theme and *.comfortable/*.compact density files
│   └── component/           # 17 theme-agnostic component token JSON files
├── schemas/
│   └── dtcg-2025.10-format.json # Vendored official W3C DTCG 2025.10 Format JSON Schema
├── scripts/
│   └── format.js            # Canonical JSON formatter (`format` / `format:check`)
├── utils/                   # Typed isomorphic color, contrast, audit, token, and helper modules
└── test/
    ├── token-contract.test.js # DTCG schema, alias $type, 3-tier boundary, parity & OKLCH/hex checks
    ├── contrast.test.js       # Automated APCA & WCAG contrast checks (Light & Dark)
    └── web-extension.test.js  # org.pact.web letter-spacing and token formatting checks
```

---

## Development

```bash
# Run full DTCG schema, contract, and APCA/WCAG contrast test suite
pnpm --filter @pact-design/tokens test

# Check or apply canonical JSON formatting
pnpm --filter @pact-design/tokens format:check
pnpm --filter @pact-design/tokens format

# Typecheck utility declarations
pnpm --filter @pact-design/tokens typecheck
```
