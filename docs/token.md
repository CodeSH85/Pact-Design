# Pact Design — Token Specification

All emitted token files strictly follow the **W3C Design Tokens Community Group (DTCG) Format Module 2025.10** specification (`$value`, `$type`, `$description`, `$extensions`). See <https://www.designtokens.org/tr/2025.10/format/> for full specification details.

---

## 1. Architecture & Principles

### 1.1 Three-Tier Token Hierarchy (Category–Type–Item)

Pact Design organizes design tokens into a single canonical tree (`tokens = { pd: { global, system, component } }`) in `packages/tokens/src/`, following Material 3's **Category–Type–Item** taxonomy and W3C DTCG 2025.10 (`$value`, `$type`, `$root`):

1. **Global (`pd.global.<domain>.*`)**: Foundation primitives with no semantic meaning across 10 domains (`color`, `opacity`, `spacing`, `size`, `layout`, `border`, `radius`, `elevation`, `motion`, `font`).
2. **System (`pd.system.<domain>.*`)**: Semantic tokens representing themeable UI roles, hierarchy, density, and layout (`color`, `opacity`, `spacing`, `size`, `layout`, `border`, `radius`, `elevation`, `motion`, `font`).
3. **Component (`pd.component.<component>[.<variant-or-part>].<property>[.<state>]`)**: Scoped tokens bound to explicit property slots (`bg`, `text`, `border`, `icon`, `dot`, `shadow`, etc.) of specific UI components.

#### Global Level (`packages/tokens/src/global/*.ts` → `build/global/*.json`)

- Each file owns one disjoint namespace (`border`, `color`, `elevation`, `layout`, `motion`, `opacity`, `radius`, `sizing` → `size`, `spacing`, `typography` → `font`) with no cross-file merging.
- Serves as the single source of truth for raw values (OKLCH colors including `scrim` and `shadow` alphas, `rem`/`px` dimensions, font weights, stroke styles, durations, cubic-bezier curves).
- Uses numeric scales (`00`, `01`, `02`… or `50`–`1200` / `100`–`1200` for color palettes) rather than semantic names.

> [!IMPORTANT]
> Never reference `pd.global.*` tokens directly in application or component stylesheets. Always consume `pd.system.*` (or `pd.component.*`) tokens so themes and density adjustments propagate automatically.

#### System Level (`packages/tokens/src/system/*.ts` → `build/system/*.json`)

- Maps `pd.global.*` primitives to semantic roles (`color.{palette, surface, fg, border, primary..neutral, shadow}`, `opacity`, `border.{width, focus}`, `radius`, `spacing`, `size.{3xs..5xl, control, icon}`, `layout.{breakpoint, container}`, `font`, `elevation.{xs..xl, focus, z}`, `motion.{duration, easing}`).
- Uses DTCG `$root` for base values inside nested state groups (e.g., `pd.system.color.surface.layer-1.$root` → `--pd-system-color-surface-layer-1`, `pd.system.color.surface.layer-1.hover` → `--pd-system-color-surface-layer-1-hover`).
- Uses a unified **T-shirt sizing scale** (`xs`, `sm`, `md`, `lg`, `xl`, with `3xs`–`5xl` extensions for spacing/sizing) anchored around `md`.

#### Component Level (`packages/tokens/src/component/*.ts` → `build/component/*.json`)

- Maps `pd.system.*` tokens to explicit component property slots (`bg`, `text`, `border`, `icon`, `dot`) and interactive state groups (`$root`, `hover`, `active`, `selected`, `disabled`, `focus`, `invalid`), enabling scoped customization without breaking system-wide semantics.

### 1.2 Structural Conventions & Compilation Pipeline

- **1:1 Source-to-CSS Path**: The object path in `packages/tokens/src/` maps directly to emitted DTCG JSON and CSS variables (with `$root` stripped by `name/dtcg-kebab` in `@pact-design/styles`).
- **Minimal Factory (`packages/tokens/src/factory.ts`)**: Provides typed leaf constructors (`oklch`, `oklchPalette`, `rem`, `px`, `ms`, `num`, `ref`, `refMap`, `themed`, `scale`, `typography`, `shadow`) with compile-time path validation (`TokenPath`, `TypedTokenPath`).
- **Decoupled Emission & Compilation**:
  - `@pact-design/tokens` (`scripts/build.ts`) emits **pure W3C DTCG 2025.10 JSON** mirroring `src/` (`build/global/*.json`, `build/system/*.json`, `build/component/*.json`), with Primer-style self-contained `system/color.{light,dark}.json` and `system/opacity.{light,dark}.json` theme snapshots.
  - `@pact-design/styles` (`scripts/build.ts`) compiles those DTCG JSON files via **Style Dictionary v5 + Lightning CSS** into atomic CSS files (`tokens/global.css`, `tokens/system.css`, `tokens/themes/light.css`, `tokens/themes/dark.css`, `tokens/component.css`, `tokens/index.css`), all-in-one bundles (`index.css`, `layered.css`), and the UnoCSS preset (`uno/`).

---

## 2. Theming Strategy (Light & Dark Modes)

Pact Design implements theming at the **System** layer (`pd.system.color.*` and `pd.system.opacity.*`) using explicit side-by-side declarations via `color({ light, dark })` and `themed(light, dark)`:

- **100% Identical Token Paths**: Light and Dark values are paired directly on every leaf token. Theme names (`light` / `dark`) are never embedded in token paths.
- **Self-Contained Theme Snapshots**: `@pact-design/tokens` resolves the canonical tree for `'light'` and `'dark'` via `utils/theme.js` and emits complete `build/system/color.{light,dark}.json` and `build/system/opacity.{light,dark}.json` snapshots with 100% key parity.
- **CSS Theme Emission**: `@pact-design/styles` emits `:root, [data-theme="light"]` defaults (`tokens/themes/light.css`) and `[data-theme="dark"]` plus `@media (prefers-color-scheme: dark)` (`:root:not([data-theme="light"])` / `[data-theme="system"]`) overrides (`tokens/themes/dark.css`), omitting identical dark values that do not differ from light.
- **Runtime Brand & Surface Re-Theming**: `pd.system.color.palette.{primary, secondary, surface}.*` acts as an indirection layer so overriding palette variables at runtime automatically re-tints semantic roles, surfaces, and `color-mix()` focus halos.

---

## 3. Token Categories

### 3.1 Color & Opacity (`src/{global,system}/color.ts`, `opacity.ts`)

#### Global Palettes (`build/global/color.json`)

- **Color Space**: Perceptually uniform **OKLCH** (`colorSpace: "oklch"`, `components: [L, C, H]`, `alpha`, plus sRGB `hex` fallback).
- **13 Color Scales**: `gray` (13 steps: `50`, `100`–`1200`), plus `coolGray`, `warmGray`, `cyan`, `blue`, `indigo`, `purple`, `magenta`, `red`, `orange`, `yellow`, `green` (clean emerald hue at `H = 148°`), and `mint` (12 steps each: `100`–`1200`), alongside `scrim.{01, 02}`, `shadow.{01..10}`, `white` (`#ffffff`), and `black` (`#000000`).
- **Perceptual Lightness Curve**:
  - `50` (`L = 0.984`, `gray` only) → `100` (`0.968`) → `200` (`0.930`) → `300` (`0.870`) → `400` (`0.790`) → `500` (`0.698`) → **`600` (`0.550`, WCAG AA + APCA midpoint)** → `700` (`0.468`) → `800` (`0.396`) → `900` (`0.344`) → `1000` (`0.288`) → `1100` (`0.244`) → `1200` (`0.208`).
  - `yellow` uses elevated high-luminance light steps (`100`–`500`: `0.975`, `0.945`, `0.895`, `0.825`, `0.725`), joining the standard curve at `600` (`0.550`).
- **APCA, WCAG 2.1 AA & sRGB Gamut Baseline**:
  - All `600`–`1200` shades pass **both APCA `|Lc| >= 60` and WCAG 2.1 AA `>= 4.5:1`** against `#ffffff`.
  - All 157 palette shades lie 100% within the standard sRGB gamut.

#### System Surface Layers & Interactive States (`pd.system.color.surface.*`)

Workspace surfaces reference `pd.system.color.palette.surface.*` (`0` = `white`, `50`–`1200` = `gray.50`–`1200`):

| Token | Light Value | Dark Value | Semantic Role |
| :--- | :--- | :--- | :--- |
| `surface.base` | `palette.surface.0` (`#ffffff`) | `palette.surface.1200` (`#181818`) | Lowest application canvas / page background. |
| `surface.layer-1.$root` | `palette.surface.50` (`#fafafa`) | `palette.surface.1100` (`#202020`) | Primary structural chrome (`TopNav`, `Side-Nav`, inspector panels, cards). |
| `surface.layer-1.hover` | `palette.surface.100` | `palette.surface.1000` | Neutral hover state on `layer-1` surfaces. |
| `surface.layer-1.active` | `palette.surface.200` | `palette.surface.900` | Neutral pressed state on `layer-1` surfaces. |
| `surface.layer-1.selected.$root` | `palette.surface.200` | `palette.surface.900` | Neutral selected state on `layer-1` surfaces. |
| `surface.layer-1.selected.hover` | `palette.surface.300` | `palette.surface.800` | Hover state on a selected `layer-1` item. |
| `surface.layer-2.$root` | `palette.surface.100` (`#f4f4f4`) | `palette.surface.1000` (`#2b2b2b`) | Nested panels, inset surfaces, and table containers. |
| `surface.layer-2.hover` | `palette.surface.200` | `palette.surface.900` | Neutral hover state on `layer-2` surfaces. |
| `surface.layer-2.active` | `palette.surface.300` | `palette.surface.800` | Neutral pressed state on `layer-2` surfaces. |
| `surface.layer-2.selected.$root` | `palette.surface.200` | `palette.surface.900` | Neutral selected state on `layer-2` surfaces. |
| `surface.layer-2.selected.hover` | `palette.surface.300` | `palette.surface.800` | Hover state on a selected `layer-2` item. |
| `surface.elevated` | `palette.surface.0` | `surface.layer-2.$root` | Floating surfaces (popovers, modals, dropdowns), paired with `pd.system.elevation.*`. |
| `surface.hover` / `active` / `selected` | `100` / `200` / `200` (`hover: 300`) | `1000` / `900` / `900` (`hover: 800`) | Base interactive surface states. |
| `surface.control.$root` / `hover` | `300` / `400` | `800` / `700` | Resting and hovered neutral control tracks (Switch unchecked track, Slider rail). |
| `surface.disabled` | `palette.surface.200` | `palette.surface.1000` | Disabled control fill surface. |
| `surface.backdrop` | `global.color.scrim.01` (`α 0.48`) | `global.color.scrim.02` (`α 0.68`) | Translucent scrim behind modals and sheets. |

#### System Foreground Hierarchy (`pd.system.color.fg.*`)

Engineered to pass **APCA** (`Lc`) and **WCAG 2.1 AA** across all background and interactive layers:

| Token | Light Value | Dark Value | Semantic Role |
| :--- | :--- | :--- | :--- |
| `fg.$root` | `palette.surface.1100` | `palette.surface.200` | Primary headings, body copy, table cells, identifiers. |
| `fg.muted` | `palette.surface.900` | `palette.surface.300` | Subheaders, form labels, secondary metadata. |
| `fg.subtle` | `palette.surface.700` | `palette.surface.400` | Captions, helper text, timestamps, placeholder cues. |
| `fg.disabled` | `palette.surface.500` | `palette.surface.600` | Disabled labels and inactive controls. |

#### System Border Colors (`pd.system.color.border.*`)

| Token | Light Value | Dark Value | Semantic Role |
| :--- | :--- | :--- | :--- |
| `border.subtle` | `palette.surface.200` | `palette.surface.900` | Internal panel dividers and dense table row hairlines. |
| `border.$root` | `palette.surface.300` | `palette.surface.800` | Default container, card, and panel borders. |
| `border.strong` | `palette.surface.600` | `palette.surface.400` | High-contrast form input borders (`WCAG >= 3.0:1`). |
| `border.focus.$root` | `primary.border.strong` | `primary.border.strong` | Keyboard focus ring indicator. |
| `border.focus.danger` | `danger.border.strong` | `danger.border.strong` | Invalid / danger focus ring indicator. |
| `border.focus.halo` | `border.focus.$root` + `org.pact.alpha: {pd.system.opacity.halo}` | *(same alias)* | Dynamic `color-mix(in oklch, …)` translucent focus halo (`20%` Light / `28%` Dark). |
| `border.focus.danger-halo` | `border.focus.danger` + `org.pact.alpha: {pd.system.opacity.halo}` | *(same alias)* | Dynamic `color-mix(in oklch, …)` translucent danger focus halo. |

#### System Semantic Role Tonal Scales (`pd.system.color.<role>.*`)

Each semantic role (`primary`, `secondary`, `success`, `danger`, `warning`, `info`, `neutral`) decouples **theme-adaptive tonal emphasis** from **component interaction states** (`hover` / `active` live at the `component.*` layer and reference these tonal stops):

1. **Solid Fill Tones (`<role>.$root`, `strong`, `stronger`, `on-<role>.$root`)**: Consistent light-text (`white`) on deep-background hierarchy in both Light and Dark themes, passing both **APCA (`|Lc| >= 60`)** and **WCAG 2.1 AA (`>= 4.5:1`)**.
2. **Vivid Filled Accent (`<role>.vivid`)**: `600` (Light & Dark) for saturated filled controls with white knobs/icons (e.g. Switch checked track).
3. **Tinted Container Tones (`<role>.subtle`, `muted`, `soft`, `on-<role>.subtle`, `<role>.border.$root`)**: Soft same-hue backgrounds (`100 / 200 / 300` Light, `1000 / 900 / 800` Dark) paired with `on-<role>.subtle` (`800` Light, `300` Dark).
4. **Foreground Text & Icons (`<role>.text.{ $root, strong, stronger }`)**: `700 → 800 → 900` in Light and `400 → 300 → 200` in Dark.
5. **Strong Graphic Borders (`<role>.border.strong`)**: `600` (Light) / `400` (Dark) for active underlines, invalid borders, and focus rings (`WCAG >= 3.0:1`).

| Role | Hue Source | Light Solid (`$root / strong / stronger / on`) | Dark Solid (`$root / strong / stronger / on`) | Vivid (`Light` / `Dark`) | Light Tinted (`subtle / muted / soft / on / border`) | Dark Tinted (`subtle / muted / soft / on / border`) | Text (`Light` / `Dark`) | Border Strong (`Light` / `Dark`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Primary** | `palette.primary` (`indigo`) | `600 / 700 / 800 / white` | `700 / 600 / 800 / white` | `600` / `600` | `100 / 200 / 300 / 800 / 300` | `1000 / 900 / 800 / 300 / 800` | `700–900` / `400–200` | `600` / `400` |
| **Secondary** | `palette.secondary` (`blue`) | `700 / 800 / 900 / white` | `700 / 600 / 800 / white` | `600` / `600` | `100 / 200 / 300 / 800 / 300` | `1000 / 900 / 800 / 300 / 800` | `700–900` / `400–200` | `600` / `400` |
| **Success** | `green` | `600 / 700 / 800 / white` | `700 / 600 / 800 / white` | `600` / `600` | `100 / 200 / 300 / 800 / 300` | `1000 / 900 / 800 / 300 / 800` | `700–900` / `400–200` | `600` / `400` |
| **Danger** | `red` | `600 / 700 / 800 / white` | `700 / 600 / 800 / white` | `600` / `600` | `100 / 200 / 300 / 800 / 300` | `1000 / 900 / 800 / 300 / 800` | `700–900` / `400–200` | `600` / `400` |
| **Warning** | `orange` | `600 / 700 / 800 / white` | `700 / 600 / 800 / white` | `600` / `600` | `100 / 200 / 300 / 800 / 300` | `1000 / 900 / 800 / 300 / 800` | `700–900` / `400–200` | `600` / `400` |
| **Info** | `blue` | `600 / 700 / 800 / white` | `700 / 600 / 800 / white` | `600` / `600` | `100 / 200 / 300 / 800 / 300` | `1000 / 900 / 800 / 300 / 800` | `700–900` / `400–200` | `600` / `400` |
| **Neutral** | `coolGray` | `700 / 800 / 900 / white` | `700 / 600 / 800 / white` | `600` / `600` | `100 / 200 / 300 / 800 / 300` | `1000 / 900 / 800 / 300 / 800` | `700–900` / `400–200` | `600` / `400` |

#### Opacity (`pd.global.opacity.*`, `pd.system.opacity.*`)

- **Global (`build/global/opacity.json`)**: `$type: "number"` scale (`00`, `05`, `08`, `12`, `16`, `20`, `24`, `28`, `32`, `48`, `64`, `80`, `100` → `0` to `1`).
- **System (`build/system/opacity.{light,dark}.json`)**: Semantic opacity roles `disabled` (`0.48`), `hover` (`0.08`), `focus` (`0.12`), `pressed` (`0.16`), plus themed `halo` (`0.2` Light / `0.28` Dark) and `scrim` (`0.48` Light / `0.64` Dark).

---

### 3.2 Typography (`src/{global,system}/typography.ts`)

#### Global Primitives (`build/global/typography.json`)

- **Families (`pd.global.font.family.*`)**: `sans` (`["Inter", "ui-sans-serif", "system-ui", "PingFang TC", "PingFang SC", "Microsoft JhengHei", "Microsoft YaHei", "Noto Sans CJK TC", "Noto Sans CJK SC", "sans-serif"]`), `mono` (`["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"]`).
- **Sizes (`pd.global.font.size.01`–`13`)**: `0.5rem` (8px) through `3.75rem` (60px).
- **Weights (`pd.global.font.weight.01`–`05`)**: `300`, `400`, `500`, `600`, `700`.
- **Line Heights (`pd.global.font.line-height.01`–`09`)**: Unitless ratios from `1.1` to `1.7`.
- **Letter Spacing (`pd.global.font.letter-spacing.01`–`10`)**: `-0.04rem` to `0.05rem` (`05` = `0rem`).

#### System Semantic Font Families, Weights & Composite Scales (`build/system/typography.json`)

- `pd.system.font.family.{sans, mono}` and `pd.system.font.weight.{normal, medium, bold}` (`400`, `500`, `600`).
- Composite typography tokens (`$type: "typography"`) referencing semantic families and weights:

| Category | Scale | Sizes (`px` / `rem`) | Default Weight | Line Height | Letter Spacing | Purpose |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `pd.system.font.display` | `sm`, `md` | 36px, 48px | `bold` (600) | `1.1`–`1.15` | `-0.03` to `-0.02rem` | Hero metrics and large callouts. |
| `pd.system.font.heading` | `xs`–`xl` (`$root` & `normal`) | 16px, 18px, 20px, 24px, 32px | `bold` (600) / `normal` (400) | `1.2`–`1.4` | `-0.02` to `0rem` | Page, section, panel, and dialog titles. |
| `pd.system.font.body` | `sm`, **`md`**, `lg` | 14px, **16px**, 18px | `normal` (400) | `1.5`–`1.6` | `0rem` | Reading copy and table content (`md` = `1rem`). |
| `pd.system.font.label` | `xs`, `sm`, **`md`**, `lg` | 12px, 14px, **16px**, 18px | `normal` (400) | `1.3` | `0` to `0.02rem` | Form labels, buttons, tabs, and navigation items. |
| `pd.system.font.caption` | `sm`, `md` | 10px, 12px | `normal` (400) | `1.4` | `0.01` to `0.02rem` | Captions, footnotes, and helper annotations. |
| `pd.system.font.mono` | `xs`, `sm` | 12px, 14px | `normal` (400) | `1.4` | `0rem` | Identifiers, version strings, hashes, and code snippets. |

For numeric table columns and metrics retaining the proportional `sans` typeface, pair with `font-variant-numeric: tabular-nums` (`.tabular-nums`).

---

### 3.3 Spacing (`src/{global,system}/spacing.ts`)

- **Global (`pd.global.spacing.00`–`13`)**: `0px` (`00`), `0.0625rem` (1px) hairline, and `0.125rem` (2px) up to `4rem` (64px).
- **System (`pd.system.spacing.*`)**: Anchored at `md = 0.5rem` (8px) for dense desktop & data UI: `none` (0px), `3xs` (1px), `2xs` (2px), `xs` (4px), `sm` (6px), **`md` (8px)**, `lg` (12px), `xl` (16px), `2xl` (20px), `3xl` (24px), `4xl` (32px), `5xl` (48px).

---

### 3.4 Sizing & Density (`src/{global,system}/sizing.ts`)

- **Global (`pd.global.size.01`–`13`)**: `0.25rem` (4px) through `5rem` (80px).
- **System Base Sizes (`pd.system.size.{3xs..5xl}`)**: `4px`, `8px`, `16px`, `20px`, **`24px` (`md`)**, `32px`, `36px`, `40px`, `48px`, `64px`, `80px`.
- **Control Height Density (`pd.system.size.control.{xs..xl}`)**:
  - `xs` (`24px`) — Ultra-compact (inline table actions, dense tree nodes)
  - `sm` (`28px`) — Compact (high-density toolbars, compact buttons/inputs)
  - `md` (`32px`) — Default desktop density
  - `lg` (`36px`) — Comfortable density
  - `xl` (`40px`) — Spacious density
- **Icon Sizing (`pd.system.size.icon.{xs..xl}`)**: `xs` (`12px`), `sm` (`16px`), `md` (`20px`), `lg` (`24px`), `xl` (`32px`).

---

### 3.5 Border, Focus Ring & Radius (`src/{global,system}/border.ts`, `radius.ts`)

- **Border Width (`pd.system.border.width.*`)**: `none` (`0px`), `sm` (`1px`), `md` (`2px`), `lg` (`3px`).
- **Focus Ring Geometry (`pd.system.border.focus.*`)**:
  - `width` (`2px`), `style` (`solid`), `offset.$root` (`2px`), `offset.flush` (`0px`), `offset.inset` (`-2px` for `overflow: hidden` grid cells and tree rows).
- **Border Radius (`pd.system.radius.*`)**: `none` (`0px`), `2xs` (`2px`), `xs` (`4px`), `sm` (`8px`), `md` (`12px`), `lg` (`16px`), `xl` (`24px`), `2xl` (`32px`), `full` (`999rem`).

---

### 3.6 Elevation & Z-Index (`src/{global,system}/elevation.ts`)

- **Global (`pd.global.elevation.*`)**: `offset.00`–`05` (`0`–`16px`), `blur.00`–`06` (`0`–`32px`), `spread.00`–`06` (`0`, `-1px`, `-2px`, `-4px`, `1px`, `2px`, `3px`), `z-index.00`–`07` (`0`–`600`).
- **Themed Shadow Colors (`pd.system.color.shadow.{xs..xl}`)**: Maps `global.color.shadow.01`–`05` (`α 0.06`–`0.18`) in Light mode to `06`–`10` (`α 0.28`–`0.68`) in Dark mode.
- **Composite Shadows (`pd.system.elevation.*`, `$type: "shadow"`)**:
  - `xs` (`0 1px 2px 0`), `sm` (`0 2px 4px 0`), `md` (`0 4px 8px -1px`), `lg` (`0 8px 16px -2px`), `xl` (`0 16px 32px -4px`) paired with `{pd.system.color.shadow.*}`.
  - `focus.$root` (`0 0 0 3px` + `{pd.system.color.border.focus.halo}`) and `focus.danger` (`0 0 0 3px` + `{pd.system.color.border.focus.danger-halo}`).
- **Z-Index Stacking (`pd.system.elevation.z.*`)**: `base` (`0`), `docked` (`10`), `dropdown` (`100`), `sticky` (`200`), `drawer` (`300`), `modal` (`400`), `popover` (`500`), `toast` (`600`).

---

### 3.7 Motion (`src/{global,system}/motion.ts`)

Strictly functional transitions (`0ms`–`200ms`) with no decorative spring overshoot:

- **Duration (`pd.system.motion.duration.*`)**: `instant` (`0ms`), `fast` (`50ms`), `normal` (`100ms`), `slow` (`150ms`), `slower` (`200ms`).
- **Easing (`pd.system.motion.easing.*`)**: `default` (`[0.2, 0, 0, 1]`), `enter` (`[0, 0, 0.15, 1]`), `exit` (`[0.3, 0, 1, 1]`), `linear` (`[0, 0, 1, 1]`).

---

### 3.8 Layout (`src/{global,system}/layout.ts`)

- **Viewport Breakpoints (`pd.system.layout.breakpoint.*`)**: `sm` (`640px`), `md` (`768px`), `lg` (`1024px`), `xl` (`1280px`), `2xl` (`1536px`).
  - Omitted from `:root` CSS custom properties; compiled into internal `@custom-media` queries in `@pact-design/styles` and inlined at build time into `@pact-design/react/hooks`.
- **Container Widths (`pd.system.layout.container.*`)**: `xs` (`20rem`), `sm` (`24rem`), `md` (`28rem`), `lg` (`32rem`), `xl` (`36rem`), `2xl` (`42rem`), `3xl` (`48rem`).

---

### 3.9 Component Tokens (`src/component/*.ts` → `build/component/*.json`)

13 component-scoped token modules reference `pd.system.*` semantics without hardcoding raw primitives:

`alert`, `badge`, `button`, `checkbox`, `disclosure`, `field`, `modal`, `popover`, `radio`, `switch`, `tab`, `table`, `toast`.
