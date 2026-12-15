<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../site/public/PD_Logo_text_dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="../../site/public/PD_Logo_text_light.png" />
    <img alt="Pact Design" src="../../site/public/PD_Logo_text_light.png" width="260" />
  </picture>
</p>

<h1 align="center">@pact-design/core</h1>

<p align="center">
  <strong>Framework-agnostic state machines, DOM kernels, utilities, and WAI-ARIA prop-getters powering Pact Design component adapters.</strong>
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
  <a href="../react/README.md">@pact-design/react</a>
</p>

---

## Overview

`@pact-design/core` implements the framework-agnostic interactive behavior layer of Pact Design (`@pact-design/tokens -> @pact-design/styles -> @pact-design/core -> @pact-design/react` and future `@pact-design/vue`). It contains zero React or Vue runtime dependencies and zero runtime dependency on `@pact-design/tokens`.

Specialized headless engines are encapsulated behind Pact facades:

- `@floating-ui/dom`: Floating positioning, collision flipping, viewport shifting, and trigger-width matching (`kernel/popper`).
- `@internationalized/date`: Locale-aware calendar math and date segment manipulation (`components/calendar`, `components/date-field`).
- `@tanstack/table-core`: Tree-shaken table sorting, row selection, and column sizing/resizing (`components/table`).
- `@tanstack/virtual-core`: Windowed list and table virtualization with SSR fallback (`components/virtualizer`).

---

## Package Exports

| Export | Target | Description |
| :--- | :--- | :--- |
| `@pact-design/core` | `./dist/index.js` | Barrel export of kernel, utilities, and all component cores |
| `@pact-design/core/kernel` | `./dist/kernel/index.js` | `createStore`, DOM/data-attr helpers, focus utilities, roving index, dismissable layer stack, overlay utilities, popper wrapper, and collection engine |
| `@pact-design/core/utils` | `./dist/utils/index.js` | Build-time inlined breakpoints, badge placement/truncation, pagination range calculation, and clearable prop resolution |
| `@pact-design/core/components` | `./dist/components/index.js` | All component state machines and WAI-ARIA prop-getters |
| `@pact-design/core/<name>` | `./dist/components/<name>/index.js` | Per-component subpath export (e.g., `@pact-design/core/button`, `@pact-design/core/table`) |

---

## Package Structure

```txt
packages/core/
├── src/
│   ├── kernel/              # store, dom, focus, roving, layer, overlay, popper, collection
│   ├── utils/               # breakpoints (inlined from tokens), badge, pagination, clearable
│   ├── components/          # 33 framework-agnostic component cores (button .. table)
│   └── index.ts             # Package root entrypoint
├── scripts/
│   └── build.ts             # TypeScript compiler + Rolldown breakpoints inliner
├── test/
│   ├── kernel.test.js       # Store, DOM, roving, and layer-stack tests
│   ├── utils.test.js        # Breakpoints, badge, pagination, and clearable tests
│   └── components.test.js   # Component core & zero-framework dependency boundary tests
└── dist/                    # Compiled ESM JS and .d.ts declarations (gitignored)
```

---

## Development

```bash
# Build ESM output, TypeScript declarations, and inlined breakpoints
pnpm --filter @pact-design/core build

# Run unit and boundary tests
pnpm --filter @pact-design/core test

# Typecheck
pnpm --filter @pact-design/core typecheck
```
