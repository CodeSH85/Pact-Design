import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseCssVariables } from '@pact-design/tokens/utils/contrast.js'
import { breakpoints, containers } from '@pact-design/tokens/breakpoints'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT_DIR = path.resolve(__dirname, '..')
const require = createRequire(import.meta.url)

const TOKENS_CSS_PATH = require.resolve('@pact-design/tokens/css')
const INDEX_CSS_PATH = path.join(ROOT_DIR, 'build/css/index.css')
const LAYERED_CSS_PATH = path.join(ROOT_DIR, 'build/css/layered.css')
const TOKENS_OUT_CSS_PATH = path.join(ROOT_DIR, 'build/css/tokens.css')
const THEME_CSS_PATH = path.join(ROOT_DIR, 'build/css/theme.css')
const RESET_CSS_PATH = path.join(ROOT_DIR, 'build/css/reset.css')
const COMPONENTS_CSS_PATH = path.join(ROOT_DIR, 'build/css/components.css')
const COMPONENTS_DIR_PATH = path.join(ROOT_DIR, 'build/css/components')
const UNO_PRESET_PATH = path.join(ROOT_DIR, 'build/uno/preset.js')
const UNO_TYPES_PATH = path.join(ROOT_DIR, 'build/uno/preset.d.ts')

const EXPECTED_THEME_SLOTS = [
  'breakpoints',
  'containers',
  'colors',
  'borderColor',
  'ringColor',
  'outlineColor',
  'spacing',
  'width',
  'height',
  'minWidth',
  'maxWidth',
  'minHeight',
  'maxHeight',
  'borderRadius',
  'borderWidth',
  'lineWidth',
  'ringWidth',
  'boxShadow',
  'zIndex',
  'fontFamily',
  'fontSize',
  'fontWeight',
  'lineHeight',
  'letterSpacing',
  'duration',
  'easing',
  'opacity'
]

function extractCssVarRefs(value) {
  const refs = []
  const re = /var\((--pd-[a-z0-9-]+)\)/g
  let m
  while ((m = re.exec(value)) !== null) {
    refs.push(m[1])
  }
  return refs
}

describe('@pact-design/styles Build Contract (CSS Layers + Component CSS + UnoCSS Preset)', () => {
  const tokensCss = fs.readFileSync(TOKENS_CSS_PATH, 'utf-8')
  const { lightRaw } = parseCssVariables(tokensCss)

  it('emits build/css/theme.css with light/dark/system color-scheme, shared --pd-dir, reduced-motion, and shared overlay keyframes', () => {
    const themeCss = fs.readFileSync(THEME_CSS_PATH, 'utf-8')
    assert.match(themeCss, /:where\(:root,\s*\[dir="ltr"\]\)\s*\{[\s\S]*?--pd-dir:\s*1;[\s\S]*?\}/)
    assert.match(themeCss, /:where\(\[dir="rtl"\]\)\s*\{[\s\S]*?--pd-dir:\s*-1;[\s\S]*?\}/)
    assert.match(themeCss, /:root,\s*\[data-theme="light"\],\s*\[data-theme="system"\]\s*\{[\s\S]*?color-scheme:\s*light;[\s\S]*?\}/)
    assert.match(themeCss, /\[data-theme="dark"\]\s*\{[\s\S]*?color-scheme:\s*dark;[\s\S]*?\}/)
    assert.match(themeCss, /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{[\s\S]*?\[data-theme="system"\]\s*\{[\s\S]*?color-scheme:\s*dark;[\s\S]*?\}[\s\S]*?\}/)
    assert.match(themeCss, /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?--pd-system-motion-duration-fast:\s*0\.01ms;[\s\S]*?--pd-system-motion-duration-slower:\s*0\.01ms;[\s\S]*?\}/)
    for (const kf of ['pd-fade-in', 'pd-fade-out', 'pd-zoom-in', 'pd-zoom-out']) {
      assert.match(themeCss, new RegExp(`@keyframes\\s+${kf}\\b`), `Expected shared @keyframes ${kf} in theme.css`)
    }
  })

  it('emits granular tokens.css, reset.css, components.css, and per-component stylesheets', () => {
    const tokensOutCss = fs.readFileSync(TOKENS_OUT_CSS_PATH, 'utf-8')
    assert.match(tokensOutCss, /--pd-system-color-surface-base:/)
    assert.match(tokensOutCss, /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{[\s\S]*?\[data-theme="system"\]/)

    const resetCss = fs.readFileSync(RESET_CSS_PATH, 'utf-8')
    assert.match(resetCss, /:where\(\.pd-reset\)\s*\{/)
    assert.match(resetCss, /:where\(\.pd-reset\):where\(/)
    assert.doesNotMatch(resetCss, /&/, 'Expected Lightning CSS to flatten nested selectors in reset.css')

    const componentsCss = fs.readFileSync(COMPONENTS_CSS_PATH, 'utf-8')
    assert.match(componentsCss, /\.pd-button\s*\{/)
    assert.match(componentsCss, /\.pd-button:where\(\[data-color="?neutral"?\]/)
    assert.match(componentsCss, /\.pd-button:where\(\[data-variant="?solid"?\]/)
    assert.match(componentsCss, /\.pd-button:where\(\[data-radius="?full"?\]\)/)
    assert.match(componentsCss, /\.pd-toggle-button\s*\{/)
    assert.match(componentsCss, /\.pd-toggle-button-group\s*\{/)
    assert.doesNotMatch(componentsCss, /data-tone=/, 'Expected data-tone to be retired in favor of data-color and data-emphasis')
    assert.match(componentsCss, /\.pd-alert\s*\{[^}]*--pd-component-alert-container-radius/)
    assert.match(componentsCss, /\.pd-badge-anchor\s*\{[^}]*isolation:\s*isolate/)
    assert.doesNotMatch(componentsCss, /--pd-component-badge-anchored-ring/)
    assert.match(componentsCss, /\.pd-disclosure-icon\s*\{[^}]*--pd-component-disclosure-chevron-size/)
    assert.match(componentsCss, /\.pd-disclosure-chevron\s*\{[^}]*--pd-component-disclosure-chevron-size/)
    assert.match(componentsCss, /scaleX\(var\(--pd-dir,\s*1\)\)/)
    assert.match(componentsCss, /\.pd-disclosure-panel:where\(\[data-indent="?aligned"?\]\)/)
    assert.match(componentsCss, /\.pd-selection-control-label\s*\{[^}]*--pd-system-font-label-sm/)
    assert.match(componentsCss, /\.pd-field-button\s*\{[^}]*--pd-component-field-height-md/)
    assert.match(componentsCss, /\.pd-table-cell\s*\{[^}]*--pd-component-table-row-height-md/)
    assert.match(componentsCss, /\.pd-table\s*\{[^}]*isolation:\s*isolate/)
    assert.match(componentsCss, /div\.pd-table-header\s*\{[^}]*width:\s*100%[^}]*height:\s*100%/)
    assert.match(componentsCss, /div\.pd-table-row\s*\{[^}]*width:\s*100%[^}]*height:\s*100%/)
    assert.match(componentsCss, /\.pd-table-row\.pd-table-row-even/)
    assert.match(componentsCss, /div\.pd-table-column:not\(\[aria-colindex="?1"?\]\)/)
    assert.match(componentsCss, /div\.pd-table-cell:not\(\[aria-colindex="?1"?\]\)/)
    assert.match(componentsCss, /\.pd-table-container:where\(\[data-bordered\]\)/)
    assert.match(componentsCss, /\.pd-table-visually-hidden\s*\{/)
    assert.match(componentsCss, /\.pd-pagination-icon\s*\{[^}]*scaleX\(var\(--pd-dir,\s*1\)\)/)
    assert.match(componentsCss, /\.pd-pagination-button\s*\{[^}]*--pd-component-button-height-sm/)
    assert.doesNotMatch(
      componentsCss,
      /--_(?:bg|fg|border|height|icon-size|color-|sel-|solid-|subtle-|ghost-|text|focus-color)\b/,
      'Expected all remaining private CSS variables to be namespaced by component (--_btn-*, --_toggle-*, --_alert-*, --_badge-*, --_toast-*)'
    )
    assert.match(componentsCss, /\.pd-listbox:where\(\[data-virtual\]\)/)
    assert.match(componentsCss, /@media\s*\(forced-colors:\s*active\)/)
    assert.match(componentsCss, /@media\s*\(prefers-reduced-motion:\s*reduce\)/)
    assert.match(componentsCss, /\[dir="?rtl"?\]/)
    assert.doesNotMatch(componentsCss, /:lang\(/, 'Expected RTL selectors to use [dir="rtl"] instead of Lightning CSS :lang() fallback')
    assert.doesNotMatch(componentsCss, /&/, 'Expected Lightning CSS to flatten nested selectors in components.css')

    for (const fileName of [
      'button.css',
      'toggle-button.css',
      'alert.css',
      'badge.css',
      'selection-control.css',
      'checkbox.css',
      'radio.css',
      'switch.css',
      'slider.css',
      'separator.css',
      'field.css',
      'form.css',
      'tab.css',
      'breadcrumbs.css',
      'disclosure.css',
      'collection.css',
      'tree.css',
      'popover.css',
      'tooltip.css',
      'menu.css',
      'select.css',
      'dialog.css',
      'modal.css',
      'sheet.css',
      'toast.css',
      'calendar.css',
      'table.css',
      'pagination.css'
    ]) {
      const singlePath = path.join(COMPONENTS_DIR_PATH, fileName)
      assert.ok(fs.existsSync(singlePath), `Expected granular component stylesheet ${fileName}`)
      const singleCss = fs.readFileSync(singlePath, 'utf-8')
      assert.doesNotMatch(singleCss, /&/, `Expected flattened selectors in components/${fileName}`)
    }
  })

  it('emits self-contained build/css/index.css (unlayered components) and opt-in build/css/layered.css', () => {
    const indexCss = fs.readFileSync(INDEX_CSS_PATH, 'utf-8')
    assert.match(indexCss, /@layer pact\.tokens,\s*pact\.theme;/)
    assert.match(indexCss, /@layer pact\.tokens\s*\{[\s\S]*?--pd-system-color-surface-base:/)
    assert.match(indexCss, /@layer pact\.theme\s*\{[\s\S]*?color-scheme:\s*light;[\s\S]*?color-scheme:\s*dark;/)
    assert.doesNotMatch(indexCss, /@layer pact\.components/, 'Default index.css keeps components unlayered so unlayered resets (Tailwind v3 / UnoCSS reset / Normalize) do not wipe component styles')
    assert.match(indexCss, /:where\(\.pd-reset\)\s*\{/)
    assert.match(indexCss, /\.pd-button\s*\{[\s\S]*?\.pd-toggle-button\s*\{/)

    const layeredCss = fs.readFileSync(LAYERED_CSS_PATH, 'utf-8')
    assert.match(layeredCss, /@layer pact\.tokens,\s*pact\.theme,\s*pact\.reset,\s*pact\.components;/)
    assert.match(layeredCss, /@layer pact\.reset\s*\{[\s\S]*?:where\(\.pd-reset\)\s*\{/)
    assert.match(layeredCss, /@layer pact\.components\s*\{[\s\S]*?\.pd-button\s*\{[\s\S]*?\.pd-toggle-button\s*\{/)
  })

  it('ensures every var(--pd-*) referenced in compiled reset and component CSS exists in @pact-design/tokens/css', () => {
    const filesToCheck = [
      ['reset.css', RESET_CSS_PATH],
      ['components.css', COMPONENTS_CSS_PATH]
    ]
    const missing = []

    for (const [label, filePath] of filesToCheck) {
      const css = fs.readFileSync(filePath, 'utf-8')
      for (const ref of extractCssVarRefs(css)) {
        if (!lightRaw.has(ref)) {
          missing.push(`${label} -> ${ref}`)
        }
      }
    }

    assert.deepEqual(
      missing,
      [],
      `Dangling CSS variable references in compiled component/reset CSS:\n${missing.join('\n')}`
    )
  })

  it('ensures every component token in @pact-design/tokens/css is referenced by compiled CSS', () => {
    const combinedCss = [
      fs.readFileSync(RESET_CSS_PATH, 'utf-8'),
      fs.readFileSync(COMPONENTS_CSS_PATH, 'utf-8')
    ].join('\n')
    const usedRefs = new Set(extractCssVarRefs(combinedCss))
    const selfRefs = new Set(extractCssVarRefs(tokensCss))

    const orphans = [...lightRaw.keys()].filter(
      (name) => name.startsWith('--pd-component-') && !usedRefs.has(name) && !selfRefs.has(name)
    )

    assert.deepEqual(
      orphans,
      [],
      `Unused component tokens in @pact-design/tokens/css:\n${orphans.join('\n')}`
    )
  })

  it('exports pactTheme, pactThemeCss, pactPreset (opt-in preflights), and default preset', async() => {
    const mod = await import(`${pathToFileURL(UNO_PRESET_PATH).href}?t=${Date.now()}`)
    assert.ok(mod.pactTheme && typeof mod.pactTheme === 'object', 'Expected pactTheme export')
    assert.equal(typeof mod.pactThemeCss, 'string', 'Expected pactThemeCss export')
    assert.equal(typeof mod.pactPreset, 'function', 'Expected pactPreset function export')
    assert.equal(mod.default, mod.pactPreset, 'Expected default export to equal pactPreset')

    const defaultPreset = mod.pactPreset()
    assert.equal(defaultPreset.name, 'pact-design')
    assert.deepEqual(defaultPreset.theme, mod.pactTheme)
    assert.equal(defaultPreset.preflights, undefined, 'Expected preflights to be opt-in by default')

    const withPreflights = mod.pactPreset({ preflights: true })
    assert.ok(Array.isArray(withPreflights.preflights) && withPreflights.preflights.length === 1)
    const preflightCss = withPreflights.preflights[0].getCSS()
    assert.match(preflightCss, /color-scheme:\s*light;/)
    assert.match(preflightCss, /color-scheme:\s*dark;/)

    for (const slot of EXPECTED_THEME_SLOTS) {
      assert.ok(slot in mod.pactTheme, `Expected pactTheme.${slot} to exist`)
    }

    // Component-tier tokens are intentionally omitted from UnoCSS utility theme slots
    for (const [slot, entries] of Object.entries(mod.pactTheme)) {
      for (const [key, val] of Object.entries(entries)) {
        const serialized = typeof val === 'string' ? val : JSON.stringify(val)
        assert.ok(
          !serialized.includes('--pd-component-'),
          `Expected pactTheme.${slot}.${key} to omit component-tier token reference: ${serialized}`
        )
      }
    }

    // System semantic font families and weights map to UnoCSS typography utilities
    assert.equal(mod.pactTheme.fontFamily.sans, 'var(--pd-system-font-family-sans)')
    assert.equal(mod.pactTheme.fontFamily.mono, 'var(--pd-system-font-family-mono)')
    assert.equal(mod.pactTheme.fontWeight.normal, 'var(--pd-system-font-weight-normal)')
    assert.equal(mod.pactTheme.fontWeight.medium, 'var(--pd-system-font-weight-medium)')
    assert.equal(mod.pactTheme.fontWeight.bold, 'var(--pd-system-font-weight-bold)')

    // Focus shadow halos and system opacity utilities
    assert.equal(mod.pactTheme.boxShadow.focus, 'var(--pd-system-elevation-focus)')
    assert.equal(mod.pactTheme.boxShadow['focus-danger'], 'var(--pd-system-elevation-focus-danger)')
    assert.equal(mod.pactTheme.opacity.halo, 'var(--pd-system-opacity-halo)')
    assert.equal(mod.pactTheme.opacity.disabled, 'var(--pd-system-opacity-disabled)')

    // System layout breakpoints and containers emit raw CSS dimensions matching @pact-design/tokens/breakpoints
    assert.deepEqual(mod.pactTheme.breakpoints, breakpoints)
    assert.deepEqual(mod.pactTheme.containers, containers)

    // System border colors map to dedicated borderColor, ringColor, and outlineColor slots
    for (const slot of ['borderColor', 'ringColor', 'outlineColor']) {
      assert.equal(mod.pactTheme[slot].default, 'var(--pd-system-color-border)')
      assert.equal(mod.pactTheme[slot].subtle, 'var(--pd-system-color-border-subtle)')
      assert.equal(mod.pactTheme[slot].strong, 'var(--pd-system-color-border-strong)')
      assert.equal(mod.pactTheme[slot].focus, 'var(--pd-system-color-border-focus)')
      assert.equal(mod.pactTheme[slot]['focus-danger'], 'var(--pd-system-color-border-focus-danger)')
    }
    assert.equal(mod.pactTheme.colors.border, undefined)
    assert.equal(mod.pactTheme.colors['border-default'], undefined)
    assert.equal(mod.pactTheme.colors['border-subtle'], undefined)
  })

  it('ensures every var(--pd-*) referenced in pactTheme exists in @pact-design/tokens/css', async() => {
    const mod = await import(`${pathToFileURL(UNO_PRESET_PATH).href}?t=${Date.now() + 1}`)
    const missing = []

    const RAW_VALUE_SLOTS = new Set(['breakpoints', 'containers'])

    for (const [slot, entries] of Object.entries(mod.pactTheme)) {
      for (const [key, val] of Object.entries(entries)) {
        if (RAW_VALUE_SLOTS.has(slot)) {
          assert.match(
            String(val),
            /^\d+(\.\d+)?(px|rem|em)$/,
            `Expected raw CSS dimension for pactTheme.${slot}.${key}, got: ${String(val)}`
          )
          continue
        }

        const strings = typeof val === 'string'
          ? [val]
          : Array.isArray(val)
            ? [val[0], ...Object.values(val[1] ?? {})]
            : []

        for (const str of strings) {
          const refs = extractCssVarRefs(str)
          assert.ok(refs.length > 0, `Expected CSS var reference for pactTheme.${slot}.${key}, got: ${str}`)
          for (const ref of refs) {
            if (!lightRaw.has(ref)) {
              missing.push(`pactTheme.${slot}.${key} -> ${ref}`)
            }
          }
        }
      }
    }

    assert.deepEqual(missing, [], `Dangling CSS variable references in pactTheme:\n${missing.join('\n')}`)
  })

  it('generates TypeScript declarations in build/uno/preset.d.ts', () => {
    const dts = fs.readFileSync(UNO_TYPES_PATH, 'utf-8')
    assert.ok(dts.includes('export interface PactTheme'), 'Expected PactTheme interface in preset.d.ts')
    assert.ok(dts.includes('export interface PactPresetOptions'), 'Expected PactPresetOptions interface in preset.d.ts')
    assert.ok(dts.includes('export declare const pactTheme: PactTheme'), 'Expected pactTheme declaration in preset.d.ts')
    assert.ok(dts.includes('export declare const pactThemeCss: string'), 'Expected pactThemeCss declaration in preset.d.ts')
    assert.ok(dts.includes('export declare function pactPreset(options?: PactPresetOptions): PactPreset'), 'Expected pactPreset declaration in preset.d.ts')
  })
})
