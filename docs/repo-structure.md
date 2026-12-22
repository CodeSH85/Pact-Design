# Pact Design — Monorepo Structure & Architecture Decision

This document records the repository structure decision for **Pact Design** as a multi-package design system (`tokens`, `styles`, `core`, `react`, future `vue`, and `site`).

---

## 1. Decision Summary

We adopt the **Standard `packages/*` Monorepo Layout** managed by **`pnpm` workspaces** inside a **single Git repository**:

- **Root directory (`Pact-Design/`)**: Strictly a private workspace orchestrator (`"private": true`) managing repo-wide scripts, linting, commit hooks, and the unified lockfile—never published to npm.
- **`packages/*`**: Contains all **publishable** npm packages (`@pact-design/tokens`, `@pact-design/styles`, `@pact-design/core`, `@pact-design/react`, and future `@pact-design/vue`).
- **`site/` & `docs/`**: Contains **internal/non-published** repository architecture documents (`docs/`) and the interactive documentation & playground application (`site/`, including site MDX content under `site/content/`).

---

## 2. Repository Structure

```txt
Pact-Design/
├── package.json                 # {"private": true} — Workspace scripts & shared devDependencies
├── pnpm-workspace.yaml          # Workspace package discovery: ['site', 'packages/*']
├── pnpm-lock.yaml               # Unified lockfile for the entire monorepo
├── .npmrc                       # Workspace configuration (strict pnpm linking)
├── eslint.config.js             # Unified flat ESLint configuration
├── docs/                        # Repository-level architecture & planning docs (plain Markdown)
│   ├── roadmap.md               # Completed phases & future roadmap
│   └── repo-structure.md        # Monorepo architecture decision record (this file)
├── site/                        # pact-site — Docs, Landing Page & Playground ("private": true)
│   ├── package.json
│   ├── vite.config.ts
│   ├── uno.config.ts
│   ├── content/                 # Site-rendered MDX documentation
│   │   ├── spec/                # Introduction, principles & 8 foundation MDX pages
│   │   └── components/          # 37 component reference MDX pages
│   ├── plugins/                 # Shiki highlighting & search index Vite plugins
│   ├── public/                  # Static assets & Pact Design logos
│   └── src/                     # React 19 + Vite 8 + TanStack Router + UnoCSS + MDX (precompiled themes via pactThemePlugin)
└── packages/                    # All publishable npm packages live here
    ├── tokens/                  # @pact-design/tokens (v1.0.0)
    │   ├── package.json         # exports: "./global/*", "./system/*", "./component/*", "./utils/*"
    │   ├── src/                 # Static W3C DTCG 2025.10 JSON SSOT (global/*, system/*, component/*)
    │   ├── schemas/             # Vendored official W3C DTCG 2025.10 Format JSON Schema
    │   ├── scripts/             # Canonical token JSON formatter (`format.js`)
    │   ├── utils/               # Isomorphic color, APCA/WCAG contrast, color audit, token & string utils
    │   └── test/                # DTCG schema/contract, APCA/WCAG contrast & web-extension tests
    ├── styles/                  # @pact-design/styles (v0.1.0) — Web styling layer
    │   ├── package.json         # exports: "./css*", "./uno", "./uno/theme", "./tailwind", "./theme", "./vite"; bin: pact-theme
    │   ├── src/                 # Theme/reset CSS, 30 component stylesheets, UnoCSS/Tailwind formatters, theme compiler, CLI & Vite plugin
    │   ├── scripts/             # Style Dictionary v5 + Lightning CSS build pipeline
    │   ├── test/                # CSS/UnoCSS/Tailwind contract, color-loop & theme-compiler tests
    │   └── build/               # Compiled CSS (`css/`), UnoCSS (`uno/`), Tailwind (`tailwind/`) & theme compiler (`lib/`)
    ├── core/                    # @pact-design/core (v0.1.0) — Framework-agnostic behavior core
    │   ├── package.json         # exports: ".", "./kernel", "./utils", "./components", "./*"
    │   ├── src/                 # kernel/, utils/ (inlined breakpoints), components/*
    │   ├── scripts/             # TypeScript + Rolldown build (inlines breakpoints)
    │   ├── test/                # Kernel, utility & component-core tests
    │   └── dist/                # Compiled ESM JS & .d.ts declarations
    ├── react/                   # @pact-design/react (v0.1.0) — React component library
    │   ├── package.json         # exports: ".", "./styles.css", "./components", "./hooks", "./icons", "./provider", "./utils", "./*"
    │   ├── src/                 # 37 core-powered React components, responsive hooks, PactProvider, icons & utils
    │   ├── e2e/                 # Playwright + axe-core browser accessibility tests
    │   ├── scripts/             # TypeScript + Rolldown build (bundles default SVG icons & styles.css)
    │   ├── test/                # SSR, hook & package-integrity tests
    │   └── dist/                # Compiled ESM JS, .d.ts declarations & styles.css
    └── vue/                     # @pact-design/vue (planned) — Vue component library
```

---

## 3. Why We Chose This Structure

### 3.1 Clear Boundary Between Publishable Packages and Internal Apps

Grouping all publishable artifacts under `packages/*` while keeping `site/` and `docs/` outside `packages/*` makes it immediately obvious what gets published to npm vs. what is internal infrastructure. Release and versioning tools (such as Changesets) and CI publish pipelines can target `packages/*` with a single glob without accidentally publishing the documentation site.

### 3.2 Private Workspace Root (Eliminating the "Root-as-Package" Anti-Pattern)

Previously, the root `package.json` acted as both the monorepo root and the published `pact-design` package, while `site/` depended back on the root via `"pact-design": "workspace:*"`. Moving the token library into `packages/tokens` and marking the root `package.json` as `"private": true` resolves several issues:

- **No dependency leakage**: Repo-wide dev tools (`eslint`, `@stylistic/eslint-plugin`, `husky`, `@commitlint/cli`, `typescript`) stay in the root `devDependencies` and never leak into a published package's runtime `dependencies`.
- **No parent-child dependency cycles**: Workspace children (`site`, `styles`, `react`, future `vue`) depend on siblings (`@pact-design/tokens`, `@pact-design/styles`), not on the workspace root.
- **Clean `npm publish` surface**: Each package in `packages/*` defines its own `"files"` and `"exports"` without risking bundling root configs, `docs/`, or `site/`.

### 3.3 Separation of `@pact-design/tokens` and `@pact-design/styles` (Primer-Inspired)

Rather than mixing web-specific CSS compilation, theme rules, and UnoCSS presets into the design-token package, responsibilities are strictly decoupled across two foundation packages:

- **`@pact-design/tokens` (`packages/tokens`)**:
  - Static 3-tier W3C DTCG 2025.10 JSON single source of truth (`src/global/`, `src/system/`, `src/component/`) with Primer-style symmetric `*.light.json` / `*.dark.json` theme files and `*.comfortable.json` / `*.compact.json` density files
  - Vendored official W3C DTCG 2025.10 Format JSON Schema (`schemas/dtcg-2025.10-format.json`) and canonical formatter (`scripts/format.js`)
  - Isomorphic utilities (`utils/color.js`, `utils/contrast.js`, `utils/audit.js`, `utils/token.js`, `utils/helper.js`)
  - Automated DTCG schema/contract and APCA/WCAG verification gates (`test/token-contract.test.js`, `test/contrast.test.js`, `test/web-extension.test.js`)
  - Pure DTCG JSON distribution exported via `@pact-design/tokens/{global,system,component}/*` and `@pact-design/tokens/utils/*`
- **`@pact-design/styles` (`packages/styles`)**:
  - Style Dictionary v5 + Lightning CSS build pipeline (`scripts/build.ts`, `scripts/tokens.ts`, `scripts/expand-color-loops.ts`) emitting readable, unminified standard CSS (`minify: false`) with internal `@custom-media` resolution
  - Web theme/reset/component stylesheets (`src/css/theme.css`, `src/css/reset.css`, 30 `src/components/*.css`) and UnoCSS preset rules (`src/uno/rules.ts`, `src/uno/preset.ts`)
  - Compiled CSS outputs (`build/css/tokens/{global,system,component,index}.css`, `build/css/tokens/themes/{light,dark}.css`, `build/css/tokens/densities/{comfortable,compact}.css`, `build/css/{theme,reset,components,index,layered}.css`), split UnoCSS preset (`build/uno/{theme,preset}.js`, `preset.d.ts`), and Tailwind v4 theme (`build/tailwind/theme.css`)
  - Build-time theme compiler (`src/theme/`) exposed as `./theme`, the `pact-theme` CLI (`src/cli/`), and `pactThemePlugin` (`src/vite/`), compiled to `build/lib/`. It reads `@pact-design/tokens` at runtime, which is why `@pact-design/tokens` is a regular dependency

This ensures `@pact-design/tokens` stays 100% platform-agnostic W3C DTCG JSON while external consumers of `@pact-design/styles` and `@pact-design/react` consume pure standard CSS without needing Lightning CSS, PostCSS, or UnoCSS.

### 3.4 Single Git Repository vs. Multi-Repo / Submodules

All packages (`site`, `packages/tokens`, `packages/styles`, `packages/react`, and future `packages/vue`) live inside **one Git repository** rather than separate repositories or submodules:

- **Atomic changes**: A single pull request can add or refine a token in `packages/tokens`, update stylesheets or UnoCSS rules in `packages/styles`, consume them in `packages/react`, and update documentation and demos in `site/content/` and `site/src/`.
- **Single lockfile**: One `pnpm-lock.yaml` at the root ensures consistent dependency versions (React, Vite, UnoCSS, TypeScript, ESLint) across the entire workspace.
- **Zero-publish local linking**: Workspace changes propagate immediately via `"workspace:*"`.

### 3.5 Lowercase Directory Naming for Cross-OS Safety

All workspace package directories use strict lowercase names (`packages/tokens`, `packages/styles`, `packages/react`, `packages/vue`). While macOS uses a case-insensitive filesystem by default, Linux CI/CD runners and production build containers are strictly case-sensitive. Lowercase naming prevents broken import paths across environments.

---

## 4. Package Dependency Graph & Scoping

All publishable packages share the `@pact-design/*` scope:

```mermaid
flowchart TD
    Tokens["@pact-design/tokens<br/>(Pure W3C DTCG JSON & Utils)"]
    Styles["@pact-design/styles<br/>(Style Dictionary v5 + Lightning CSS,<br/>CSS Layers, UnoCSS Preset & Theme Compiler)"]
    Core["@pact-design/core<br/>(Framework-Agnostic Kernel, Utils & Cores)"]
    React["@pact-design/react<br/>(37 Core-Powered React Components & Hooks)"]
    Vue["@pact-design/vue<br/>(Planned Vue Components)"]
    Site["pact-site<br/>(Docs, Landing Page & Playground)"]

    Tokens --> Styles
    Tokens -. "devDependency<br/>(inlined breakpoints)" .-> Core
    Core --> React
    Core --> Vue
    Styles --> React
    Styles --> Vue
    Styles --> Site
    Tokens --> Site
    React --> Site
```

| Package | Directory | Published to npm? | Internal Dependencies |
| :--- | :--- | :---: | :--- |
| `@pact-design/tokens` | `packages/tokens` | Yes | None |
| `@pact-design/styles` | `packages/styles` | Yes | `@pact-design/tokens` (`workspace:*`) |
| `@pact-design/core` | `packages/core` | Yes | `@pact-design/tokens` in `devDependencies` (breakpoints inlined at build time via Rolldown) |
| `@pact-design/react` | `packages/react` | Yes | `@pact-design/core`, `@pact-design/styles` (`workspace:*`) |
| `@pact-design/vue` *(planned)* | `packages/vue` | Yes | `@pact-design/core`, `@pact-design/styles` (`workspace:*`) |
| `pact-site` | `site` | No (`private: true`) | `@pact-design/tokens`, `@pact-design/styles`, `@pact-design/react` (`workspace:*`) |

---

## 5. Workspace Configuration Standards

### 5.1 `pnpm-workspace.yaml`

```yaml
packages:
  - 'site'
  - 'packages/*'
```

### 5.2 Root `package.json`

The root `package.json` is strictly an orchestrator:

```json
{
  "name": "pact-design-monorepo",
  "private": true,
  "type": "module",
  "scripts": {
    "prepare": "husky",
    "build": "pnpm build:packages && pnpm --filter pact-site build",
    "build:packages": "pnpm build:tokens && pnpm build:styles && pnpm build:core && pnpm build:react",
    "build:tokens": "pnpm --filter @pact-design/tokens build",
    "build:styles": "pnpm --filter @pact-design/styles build",
    "build:core": "pnpm --filter @pact-design/core build",
    "build:react": "pnpm --filter @pact-design/react build",
    "pretest": "pnpm build:packages",
    "test": "pnpm -r test",
    "test:e2e": "pnpm --filter @pact-design/react test:e2e",
    "lint": "eslint .",
    "typecheck": "pnpm -r typecheck",
    "site:dev": "pnpm build:packages && pnpm --filter pact-site dev",
    "site:build": "pnpm build:packages && pnpm --filter pact-site build",
    "site:preview": "pnpm --filter pact-site preview"
  }
}
```

### 5.3 `.npmrc`

Avoid `node-linker=hoisted` so `pnpm` enforces strict package boundaries (preventing `styles`, `react`, or `site` from accidentally importing undeclared phantom dependencies):

```ini
auto-install-peers=true
```

---

## 6. Monorepo Tooling Strategy (Why Not Nx Today?)

### Current Stage: Native `pnpm` Workspaces

We intentionally avoid heavy monorepo orchestrators like **Nx** at this stage:

- **Fast builds**: Validating `@pact-design/tokens` (DTCG 2025.10 schema/contract + APCA/WCAG contrast suite) and building `@pact-design/styles` (Style Dictionary v5 + Lightning CSS) and `@pact-design/react` (TypeScript + Rolldown) completes in seconds. Distributed task caching adds configuration overhead (`nx.json`, daemon state) without meaningful time savings yet.
- **Simple topological graph**: `pnpm --filter` and `pnpm -r` natively handle dependency-ordered execution across `@pact-design/tokens` → `@pact-design/styles` → `@pact-design/react` → `pact-site`.

### Future Tooling Milestones

1. **When publishing packages to npm → Add [Changesets (`@changesets/cli`)](https://github.com/changesets/changesets)**:
   Manages semantic versioning, changelogs, and coordinated releases across `@pact-design/tokens`, `@pact-design/styles`, `@pact-design/react`, and future `@pact-design/vue`.
2. **When total build/test times exceed ~30–60s → Add [Turborepo](https://turbo.build/)**:
   Add a lightweight `turbo.json` on top of `pnpm` workspaces for task pipelines (`"dependsOn": ["^build"]`) and local/remote build caching.

---

## 7. Implementation Status

- [x] Create `packages/tokens/` (`@pact-design/tokens`) with static W3C DTCG 2025.10 JSON as SSOT (`src/`), vendored official DTCG 2025.10 schema (`schemas/`), canonical formatter (`scripts/format.js`), typed isomorphic `utils/`, and automated DTCG contract & APCA/WCAG contrast tests (`test/`).
- [x] Convert root `package.json` to `"private": true`, keeping only root orchestration scripts and shared lint/tooling `devDependencies`.
- [x] Update `pnpm-workspace.yaml` to include `site` and `packages/*`, and enforce strict pnpm linking in `.npmrc`.
- [x] Create `packages/styles/` (`@pact-design/styles`) compiling `@pact-design/tokens` DTCG JSON via Style Dictionary v5 + Lightning CSS into Primer-style CSS token/theme files, 30 component stylesheets, `./css` & `./css/layered` bundles, and the `./uno` preset.
- [x] Create `packages/core/` (`@pact-design/core`) with framework-agnostic kernel, build-time inlined breakpoint utilities, 33 component cores, and facades over `@floating-ui/dom`, `@internationalized/date`, `@tanstack/table-core`, and `@tanstack/virtual-core`.
- [x] Build `packages/react/` (`@pact-design/react`) with 37 core-powered React components, responsive breakpoint hooks, SSR/hook/package-integrity tests, and Playwright + `axe-core` E2E tests (zero `react-aria-components` dependency).
- [x] Build `site/` (`pact-site`) with landing page, 10 foundation specs, 37 component MDX docs with live demos, and a component playground.
- [x] Add the build-time theme compiler (`./theme`, `./vite`, `pact-theme` CLI) to `packages/styles/` and use it for the site's precompiled themes.
- [ ] Scaffold `packages/vue/` (`@pact-design/vue`) consuming `@pact-design/core` and `@pact-design/styles` when Vue component library implementation begins.
