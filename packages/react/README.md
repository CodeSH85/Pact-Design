<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../site/public/PD_Logo_text_dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="../../site/public/PD_Logo_text_light.png" />
    <img alt="Pact Design" src="../../site/public/PD_Logo_text_light.png" width="260" />
  </picture>
</p>

<h1 align="center">@pact-design/react</h1>

<p align="center">
  <strong>35 dense, compact, and accessible React UI components and responsive breakpoint hooks built on React Aria and Pact Design tokens.</strong>
</p>

<p align="center">
  <code>v0.1.0 · Active</code>
  &nbsp;·&nbsp;
  <a href="../../README.md">Monorepo README</a>
  &nbsp;·&nbsp;
  <a href="../tokens/README.md">@pact-design/tokens</a>
  &nbsp;·&nbsp;
  <a href="../styles/README.md">@pact-design/styles</a>
</p>

---

## Overview

`@pact-design/react` provides foundational, high-density React components styled with [Pact Design](https://github.com/CodeSH85/Pact-UI) tokens and [`@pact-design/styles`](../styles/README.md). Interactive components are backed by [React Aria Components](https://react-spectrum.adobe.com/react-aria/index.html) for WAI-ARIA compliance, keyboard navigation, and screen reader ergonomics—paired with compact, domain-neutral visual styling and unified `variant`, `color`, and `emphasis` props.

All **35 components** are styled with pre-compiled static CSS and require **no** UnoCSS or Tailwind CSS setup, with zero runtime dependency on `@pact-design/tokens` or third-party icon libraries.

---

## Installation

```bash
pnpm add @pact-design/react @pact-design/styles react-aria-components
```

Import the compiled Pact Design stylesheet once in your application entrypoint:

```ts
// main.tsx
import '@pact-design/react/styles.css'
// or: import '@pact-design/styles/css'
// or for Tailwind CSS v4: import '@pact-design/styles/css/layered'
```

---

## Package Exports

| Export | Target | Description |
| :--- | :--- | :--- |
| `@pact-design/react` | `./dist/index.js` | Barrel export of all components, hooks, icon utilities, and prop helpers |
| `@pact-design/react/styles.css` | `./dist/styles.css` | Compiled Pact Design CSS bundle |
| `@pact-design/react/components` | `./dist/components/index.js` | All 35 UI component modules |
| `@pact-design/react/hooks` | `./dist/hooks/index.js` | Responsive hooks (`useMediaQuery`, `useBreakpoint`, `useCurrentBreakpoint`) and breakpoint helpers |
| `@pact-design/react/utils` | `./dist/utils/index.js` | Shared prop types (`PactColor`, `PactVariant`, `ControlSize`) and normalization helpers |
| `@pact-design/react/<Component>` | `./dist/components/<Component>/index.js` | Direct per-component subpath imports (e.g., `@pact-design/react/Button`, `@pact-design/react/Table`) |

### Usage Examples

```tsx
import '@pact-design/react/styles.css'
import { Alert, Button, Table } from '@pact-design/react'
import { useBreakpoint, useCurrentBreakpoint } from '@pact-design/react/hooks'

// Or import specific component subpaths
import { Select, SelectItem } from '@pact-design/react/Select'
import { Modal, ModalContent, ModalDialog } from '@pact-design/react/Modal'
```

---

## Components (35)

### Actions & Selection
- **`Button`**: Push button and link button supporting `variant` (`solid`, `subtle`, `outline`, `ghost`, `link`), `color` (`neutral` default, `primary`, `secondary`, `info`, `success`, `warning`, `danger`), control heights (`xs`–`xl`), radii, and `icon` mode.
- **`ToggleButton` & `ToggleButtonGroup`**: Two-state toggle button with `variant`/`color` styling, active surface indicators, and segmented groups.
- **`Checkbox` & `CheckboxGroup`**: Compact checkbox with customizable check/indeterminate icon slots, label, description, and error state.
- **`Radio` & `RadioGroup`**: Mutually exclusive radio selection group with vertical and horizontal orientations, labels, and descriptions.
- **`Switch`**: Compact toggle switch with `sm` and `md` tracks.
- **`Slider`**: Single- or multi-thumb range slider (`Slider`, `SliderTrack`, `SliderFill`, `SliderThumb`, `SliderOutput`) in `sm` and `md` sizes.

### Feedback & Status
- **`Alert`**: Contextual inline banner (`Alert`, `AlertHeader`, `AlertTitle`, `AlertDescription`, `AlertActions`) supporting `color` (`info`, `success`, `warning`, `danger`), `variant` (`subtle`, `solid`, `outline`), custom icon slots, action slot, and dismissible state.
- **`Badge`**: Anchored counter/status badge overlaid on a target element with `color` (`neutral` default + semantic colors), `variant` (`solid`, `subtle`, `outline`), `size` (`xs`–`md`), logical/physical placement, `overlap`, and `offset`.
- **`Toast` & `ToastRegion`**: Floating notification queue (`toast`, `Toast`, `ToastRegion`) backed by React Aria toast primitives with `color` (`neutral`, `info`, `success`, `warning`, `danger`), `variant` (`subtle`, `solid`, `outline`), and 6 viewport placements.
- **`Tooltip` & `TooltipTrigger`**: Accessible hover/focus hint overlay with configurable delay, offset, and optional arrow.

### Navigation & Layout
- **`Breadcrumbs`**: Hierarchical navigation trail with automatic separator chevron and active item styling.
- **`Disclosure` & `DisclosureGroup`**: Expandable accordion panels with leading icon slot, rotating chevron indicator, and grouped border-divider modes.
- **`Pagination`**: Controlled/uncontrolled page navigation (`default` and `compact` variants, `xs`–`lg` sizes) with customizable icons and accessible labels.
- **`Separator`**: Horizontal or vertical divider with `subtle`, `default`, and `strong` border emphasis.
- **`Tab` & `Tabs`**: Multi-panel tab navigation supporting `underline`, `segmented`, and `pill` variants in horizontal and vertical orientations.
- **`Tree`**: Hierarchical tree grid with expandable branch chevrons, nested indentation, and keyboard/selection support.

### Overlays & Menus
- **`Menu`**: Accessible dropdown menu with declarative `items` prop or composable subcomponents (`MenuTrigger`, `MenuPopover`, `MenuList`, `MenuItem`, `MenuSection`, `MenuSeparator`).
- **`Modal`**: Dialog overlay (`Modal`, `ModalTrigger`, `ModalContent`, `ModalDialog`, `ModalHeader`, `ModalBody`, `ModalFooter`, `ModalCloseButton`) with scrim backdrop and responsive sizes (`sm`–`full`).
- **`Popover`**: Floating content container with elevation shadow, optional arrow, and placement-aware transitions.
- **`Sheet`**: Edge drawer/sheet overlay (`left`, `right`, `top`, `bottom`, `center`) with backdrop, header, scrollable body, and footer.

### Data Entry & Forms
- **`Autocomplete`**: Searchable collection input powered by React Aria `useFilter` and `SearchField`.
- **`Calendar`**: Standalone interactive calendar grid (`Calendar`, `CalendarGrid`, `CalendarCell`, `CalendarHeading`) powered by `@internationalized/date`.
- **`ComboBox`**: Filterable combobox dropdown with listbox, keyboard navigation, and selection indicators.
- **`DateField`**: Segmented date input with tabular numerals (`tabular-nums`) powered by `@internationalized/date`.
- **`DatePicker`**: Combines `DateField` with an interactive `Calendar` popover for date selection.
- **`Field` Primitives**: Shared form primitives (`Label`, `FieldDescription`, `FieldError`, `FieldGroup`, `Input`, `FieldButton`).
- **`FileTrigger`**: Native file upload activator wrapping any pressable trigger element.
- **`Form`**: Form container with `FormSection` and `FormActions` layout helpers.
- **`ListBox`**: Standalone selectable list primitive (`ListBox`, `ListBoxItem`, `ListBoxSection`, `ListBoxHeader`, `ListBoxSeparator`) with `plain` and `bordered` surfaces.
- **`SearchField`**: Standalone search input with leading search icon and clear button.
- **`Select`**: Collapsible select picker (`Select`, `SelectItem`, `SelectSection`) with check indicators and trigger variants.
- **`TextField`**: Single-line text input with prefix/suffix slots, clearable support, label, description, and validation error messaging.

### Data Display & Virtualization
- **`Table`**: Dense data table (`Table`, `ResizableTableContainer`, `TableHeader`, `Column`, `ColumnResizer`, `TableBody`, `Row`, `Cell`, `TableFooter`, `TableLoadMoreItem`) with sorting, row selection, column resizing, `sm`/`md`/`lg` densities, and built-in virtualization support.
- **`Virtualizer`**: Windowed collection renderer wrapping React Aria `Virtualizer` with `list`, `table`, `grid`, and `waterfall` layout presets.

---

## Responsive Hooks (`@pact-design/react/hooks`)

Breakpoint and container dimensions are derived from `@pact-design/tokens` (`global/layout.json` and `system/layout.json`) and **inlined at build time** via Rolldown so consumers have zero runtime token dependency:

- **`useMediaQuery(query, options?)`**: SSR-safe `matchMedia` subscription hook.
- **`useBreakpoint(key, options?)`**: Returns `true` when the viewport matches `>=` the named breakpoint (`sm`, `md`, `lg`, `xl`, `2xl`).
- **`useCurrentBreakpoint(options?)`**: Returns the highest active breakpoint (`'base' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'`).
- **Helpers & Constants**: `breakpoints`, `breakpointPx`, `breakpointOrder`, `containers`, `containerPx`, `containerOrder`, `minWidth()`, `maxWidth()`, `containerMinWidth()`, and `resolveActiveBreakpoint()`.

---

## Package Structure

```txt
packages/react/
├── src/
│   ├── components/          # 35 React Aria component directories + barrel index.ts
│   ├── hooks/               # useMediaQuery, useBreakpoint, useCurrentBreakpoint & breakpoints
│   ├── icons/               # Built-in SVG icon defaults & renderIcon slot helper
│   ├── utils/               # Shared PactColor, PactVariant, ControlSize & prop resolvers
│   ├── internal/            # Internal className & data-* attribute helpers
│   └── index.ts             # Package root entrypoint
├── scripts/
│   └── build.ts             # TypeScript + Rolldown build (inlines breakpoints & icons)
├── test/
│   ├── components.test.js   # SSR & component rendering tests
│   ├── hooks.test.js        # Breakpoint & media-query hook tests
│   └── package.test.js      # Export, 'use client' & zero-leak dependency integrity tests
└── dist/                    # Compiled ESM JS, .d.ts & styles.css (gitignored)
```

---

## Development

```bash
# Build components, hooks, declarations & bundled styles.css
pnpm --filter @pact-design/react build

# Run SSR, hook & package-integrity tests
pnpm --filter @pact-design/react test

# Typecheck
pnpm --filter @pact-design/react typecheck
```
