<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../site/public/PD_Logo_text_dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="../../site/public/PD_Logo_text_light.png" />
    <img alt="Pact Design" src="../../site/public/PD_Logo_text_light.png" width="260" />
  </picture>
</p>

<h1 align="center">@pact-design/react</h1>

<p align="center">
  <strong>37 dense, compact, and accessible React UI components and responsive breakpoint hooks powered by @pact-design/core and Pact Design tokens.</strong>
</p>

<p align="center">
  <code>v0.1.0 · Active</code>
  &nbsp;·&nbsp;
  <a href="../../README.md">Monorepo README</a>
  &nbsp;·&nbsp;
  <a href="../tokens/README.md">@pact-design/tokens</a>
  &nbsp;·&nbsp;
  <a href="../styles/README.md">@pact-design/styles</a>
  &nbsp;·&nbsp;
  <a href="../core/README.md">@pact-design/core</a>
</p>

---

## Overview

`@pact-design/react` provides foundational, high-density React components styled with [Pact Design](https://github.com/CodeSH85/Pact-UI) tokens and [`@pact-design/styles`](../styles/README.md). Interactive behavior, keyboard navigation, focus management, and WAI-ARIA prop-getters are powered by [`@pact-design/core`](../core/README.md)—paired with compact, domain-neutral visual styling and unified `variant`, `color`, and `emphasis` props.

All **37 components** are styled with pre-compiled static CSS and require **no** UnoCSS or Tailwind CSS setup, with zero runtime dependency on `react-aria-components`, `@pact-design/tokens`, or third-party icon libraries.

---

## Installation

```bash
pnpm add @pact-design/react @pact-design/styles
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
| `@pact-design/react/components` | `./dist/components/index.js` | All 37 UI component modules |
| `@pact-design/react/hooks` | `./dist/hooks/index.js` | Responsive hooks (`useMediaQuery`, `useBreakpoint`, `useCurrentBreakpoint`) and breakpoint helpers |
| `@pact-design/react/provider` | `./dist/provider/index.js` | `PactProvider`, `usePactConfig`, `usePortalContainer`, and `DEFAULT_PACT_MESSAGES` |
| `@pact-design/react/icons` | `./dist/icons/index.js` | `renderIcon` slot helper and icon types |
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

## Provider (`@pact-design/react/provider`)

`PactProvider` is optional. Without it, components use the document body as the portal container and English labels.

```tsx
import { PactProvider } from '@pact-design/react/provider'

<PactProvider
  locale="zh-TW"
  portalContainer={() => document.getElementById('overlay-root')}
  messages={{ close: '關閉', clear: '清除', searchPlaceholder: '搜尋…' }}
>
  <App />
</PactProvider>
```

| Prop | Description |
| :--- | :--- |
| `locale` | BCP 47 locale for date and calendar components |
| `portalContainer` | Element, ref, or function returning the element that overlays (`Modal`, `Sheet`, `Popover`, `Menu`, `Select`, `Tooltip`, `Toast`, …) render into |
| `messages` | Partial override of the built-in accessible labels (`close`, `clear`, `previousMonth`, `removeItem(label)`, `selectRow(id)`, …); see `DEFAULT_PACT_MESSAGES` |

Providers can be nested. An inner provider inherits unset values from the outer one and merges `messages`.

---

## Components (37)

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
- **`Chip`**: Compact solid-fill inline status and removable filter chip (`color`, `size`, `radius`, leading `dot`/`icon`, `closable`, `onClose`, `disabled`).
- **`Toast` & `ToastRegion`**: Floating notification queue (`toast`, `toastQueue`, `ToastQueue`, `Toast`, `ToastRegion`) powered by `@pact-design/core/toast` with `color` (`neutral`, `info`, `success`, `warning`, `danger`), `variant` (`subtle`, `solid`, `outline`), hover/focus pause, and 6 viewport placements.
- **`Tooltip` & `TooltipTrigger`**: Accessible hover/focus hint overlay positioned via `@floating-ui/dom` with warm-up delay group, offset, and optional arrow.

### Navigation & Layout
- **`Breadcrumbs`**: Hierarchical navigation trail with automatic separator chevron and active item styling.
- **`Disclosure` & `DisclosureGroup`**: Expandable accordion panels with leading icon slot, rotating chevron indicator, and grouped border-divider modes.
- **`Panel` & `PanelGroup`**: Resizable, collapsible workspace panes (`Panel`, `PanelHeader`, `PanelBody`, `PanelFooter`, `PanelGroup`, `PanelResizeHandle`) with automatic nested surface layering (`layer="auto"`), `radius`, `borderWidth`, and `padding` options.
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
- **`Autocomplete`**: Searchable collection input powered by `@pact-design/core` `createStringFilter` (`useFilter`) and virtual-focus `SearchField` + `ListBox`.
- **`Calendar`**: Standalone interactive calendar grid (`Calendar`, `CalendarGrid`, `CalendarCell`, `CalendarHeading`) powered by `@pact-design/core/calendar` and `@internationalized/date`.
- **`ComboBox`**: Filterable single- and multi-select combobox dropdown with virtual-focus listbox, keyboard navigation, tags, and clearable support.
- **`DateField`**: Segmented date input with locale-ordered spinbutton segments and tabular numerals (`tabular-nums`) powered by `@pact-design/core/date-field`.
- **`DatePicker`**: Combines `DateField` with an interactive `Calendar` popover for date selection.
- **`Field` Primitives**: Shared form primitives (`Label`, `FieldDescription`, `FieldError`, `FieldGroup`, `Input`, `FieldButton`).
- **`FileTrigger`**: Native file upload activator wrapping any clickable trigger element (`accept`, `multiple`, `onFilesChange`).
- **`Form`**: Form container with `FormSection` and `FormActions`. Server `validationErrors` reach `TextField`, `SearchField`, `Select`, `ComboBox`, `Checkbox`, `Radio`, `DateField`, and `DatePicker` by field `name` through `FormContext`; custom fields can use `useFormFieldValidation`.
- **`ListBox`**: Standalone selectable list primitive (`ListBox`, `ListBoxItem`, `ListBoxSection`, `ListBoxHeader`, `ListBoxSeparator`) with `plain` and `bordered` surfaces and optional `<Virtualizer>` windowing.
- **`SearchField`**: Standalone search input with leading search icon, `Escape` clear, and `Enter` submit.
- **`Select`**: Collapsible single- and multi-select picker (`Select`, `SelectItem`, `SelectSection`) positioned via `@floating-ui/dom` with check indicators and clearable support.
- **`TextField`**: Single-line text input with prefix/suffix slots, clearable support, label, description, and validation error messaging.

### Data Display & Virtualization
- **`Table`**: Dense data table (`Table`, `ResizableTableContainer`, `TableHeader`, `TableColumn`, `TableColumnResizer`, `TableBody`, `TableRow`, `TableCell`, `TableFooter`, `TableLoadMoreItem`) backed by `@tanstack/table-core` and `@tanstack/virtual-core` with sorting, row selection, column resizing, `sm`/`md`/`lg` row sizes (which also follow `data-density`), and built-in virtualization support.
- **`Virtualizer`**: Windowed collection renderer backed by `@tanstack/virtual-core` with `list`, `table`, `grid`, and `waterfall` layout presets.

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
│   ├── components/          # 37 core-powered React component directories + barrel index.ts
│   ├── hooks/               # useMediaQuery, useBreakpoint, useCurrentBreakpoint & breakpoints
│   ├── icons/               # Built-in SVG icon defaults & renderIcon slot helper
│   ├── provider/            # PactProvider (locale, portal container, messages)
│   ├── utils/               # Shared PactColor, PactVariant, ControlSize & prop resolvers
│   ├── internal/            # Internal Dialog, FieldChrome, store adapter & collection helpers
│   └── index.ts             # Package root entrypoint
├── e2e/                     # Playwright + axe-core accessibility, theme-scope & density-scope tests
├── scripts/
│   └── build.ts             # TypeScript + Rolldown build (bundles default SVG icons & styles.css)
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

# Run Playwright + axe-core E2E browser tests
pnpm --filter @pact-design/react test:e2e

# Typecheck
pnpm --filter @pact-design/react typecheck
```
