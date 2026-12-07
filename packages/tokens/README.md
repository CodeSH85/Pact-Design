# @pact-design/tokens

**Pure, platform-agnostic W3C DTCG 2025.10 design token JSON and isomorphic color/contrast utilities for Pact Design.**

---

## Overview

`@pact-design/tokens` is the platform-agnostic foundation of Pact Design. It authors 3-tier tokens (`global`, `system`, `component`) in a strongly typed TypeScript factory (`src/factory.ts`), emits pure W3C DTCG 2025.10 JSON files mirroring `src/` (with Primer-style self-contained `*.light.json` and `*.dark.json` theme snapshots), and enforces automated APCA/WCAG perceptual contrast gates directly against the emitted DTCG JSON.

For compiled CSS custom properties, `@custom-media` breakpoints, component stylesheets, and the UnoCSS preset, see [`@pact-design/styles`](../styles/README.md).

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
| `@pact-design/tokens/system/*` | `./build/system/*` | Semantic DTCG JSON (`color.light.json`, `color.dark.json`, `opacity.light.json`, `opacity.dark.json`, `border.json`, `elevation.json`, `layout.json`, `motion.json`, `radius.json`, `sizing.json`, `spacing.json`, `typography.json`) |
| `@pact-design/tokens/component/*` | `./build/component/*` | Component-scoped DTCG JSON (`alert.json`, `badge.json`, `button.json`, `checkbox.json`, `disclosure.json`, `field.json`, `modal.json`, `popover.json`, `radio.json`, `switch.json`, `tab.json`, `table.json`, `toast.json`) |
| `@pact-design/tokens/utils/*` | `./utils/*` | Isomorphic color (`color.js`), APCA/WCAG contrast (`contrast.js`), token (`token.js`), theme (`theme.js`), and string (`helper.js`) utilities |

### Examples

```ts
import systemLayout from '@pact-design/tokens/system/layout.json' with { type: 'json' }
import { colorValueToCss, oklchToRgb } from '@pact-design/tokens/utils/color.js'
import { calculateAPCA } from '@pact-design/tokens/utils/contrast.js'
```

---

## Package Structure

```txt
packages/tokens/
├── src/
│   ├── factory.ts           # Typed DTCG token factories, refs, and themed(light, dark)
│   ├── global/              # Raw primitives (OKLCH palettes, scales, motion, elevation, layout)
│   ├── system/              # Semantic Light/Dark themeable roles
│   ├── component/           # Scoped component tokens
│   └── index.ts             # Canonical token tree (`tokens.pd.*`)
├── scripts/
│   └── build.ts             # Emits pure W3C DTCG 2025.10 JSON mirroring src/
├── utils/                   # Isomorphic color, contrast, token, theme, and helper modules
├── test/                    # Automated DTCG build-contract and APCA/WCAG contrast tests
└── build/                   # Generated pure W3C DTCG JSON outputs (gitignored)
```

---

## Development

```bash
# Emit DTCG JSON and run build-contract + APCA/WCAG contrast tests
pnpm --filter @pact-design/tokens build

# Typecheck
pnpm --filter @pact-design/tokens typecheck
```
