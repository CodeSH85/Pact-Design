import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dimensionToCss, flattenTokenFiles, resolveTokenValue } from '@pact-design/tokens/utils/token.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT_DIR = path.resolve(__dirname, '..')
const require = createRequire(import.meta.url)

const TOKENS_BUILD_DIR = path.resolve(
  path.dirname(require.resolve('@pact-design/tokens/global/color.json')),
  '..'
)
const INDEX_CSS_PATH = path.join(ROOT_DIR, 'build/css/index.css')
const LAYERED_CSS_PATH = path.join(ROOT_DIR, 'build/css/layered.css')
const TOKENS_INDEX_CSS_PATH = path.join(ROOT_DIR, 'build/css/tokens/index.css')
const TOKENS_GLOBAL_CSS_PATH = path.join(ROOT_DIR, 'build/css/tokens/global.css')
const TOKENS_SYSTEM_CSS_PATH = path.join(ROOT_DIR, 'build/css/tokens/system.css')
const TOKENS_LIGHT_CSS_PATH = path.join(ROOT_DIR, 'build/css/tokens/themes/light.css')
const TOKENS_DARK_CSS_PATH = path.join(ROOT_DIR, 'build/css/tokens/themes/dark.css')
const TOKENS_COMFORTABLE_CSS_PATH = path.join(ROOT_DIR, 'build/css/tokens/densities/comfortable.css')
const TOKENS_COMPACT_CSS_PATH = path.join(ROOT_DIR, 'build/css/tokens/densities/compact.css')
const TOKENS_COMPONENT_CSS_PATH = path.join(ROOT_DIR, 'build/css/tokens/component.css')
const THEME_CSS_PATH = path.join(ROOT_DIR, 'build/css/theme.css')
const RESET_CSS_PATH = path.join(ROOT_DIR, 'build/css/reset.css')
const COMPONENTS_CSS_PATH = path.join(ROOT_DIR, 'build/css/components.css')
const COMPONENTS_DIR_PATH = path.join(ROOT_DIR, 'build/css/components')
const UNO_THEME_PATH = path.join(ROOT_DIR, 'build/uno/theme.js')
const UNO_THEME_TYPES_PATH = path.join(ROOT_DIR, 'build/uno/theme.d.ts')
const UNO_PRESET_PATH = path.join(ROOT_DIR, 'build/uno/preset.js')
const UNO_TYPES_PATH = path.join(ROOT_DIR, 'build/uno/preset.d.ts')
const TAILWIND_THEME_PATH = path.join(ROOT_DIR, 'build/tailwind/theme.css')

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

function extractDeclaredVars(css) {
  const vars = new Map()
  const re = /(--pd-[a-z0-9-]+):([^;}]+)/g
  let m
  while ((m = re.exec(css)) !== null) {
    vars.set(m[1], m[2].trim())
  }
  return vars
}

function extractCssVarRefs(value) {
  const refs = []
  const re = /var\((--pd-[a-z0-9-]+)\)/g
  let m
  while ((m = re.exec(value)) !== null) {
    refs.push(m[1])
  }
  return refs
}

function loadExpectedLayoutQueries() {
  const globalLayout = JSON.parse(fs.readFileSync(path.join(TOKENS_BUILD_DIR, 'global/layout.json'), 'utf-8'))
  const systemLayout = JSON.parse(fs.readFileSync(path.join(TOKENS_BUILD_DIR, 'system/layout.json'), 'utf-8'))
  const { tokens } = flattenTokenFiles({ 'global/layout.json': globalLayout, 'system/layout.json': systemLayout }, 'light')

  const breakpoints = {}
  const containers = {}
  for (const tok of tokens.values()) {
    if (tok.path[1] !== 'system' || tok.path[2] !== 'layout') continue
    const key = tok.path.slice(4).join('-')
    const cssVal = dimensionToCss(resolveTokenValue(tok.node.$value, tokens, [tok.id]))
    if (tok.path[3] === 'breakpoint') breakpoints[key] = cssVal
    if (tok.path[3] === 'container') containers[key] = cssVal
  }
  return { breakpoints, containers }
}

describe('@pact-design/styles Build Contract (Style Dictionary + Lightning CSS + UnoCSS Preset)', () => {
  const tokensGlobalCss = fs.readFileSync(TOKENS_GLOBAL_CSS_PATH, 'utf-8')
  const tokensSystemCss = fs.readFileSync(TOKENS_SYSTEM_CSS_PATH, 'utf-8')
  const tokensLightCss = fs.readFileSync(TOKENS_LIGHT_CSS_PATH, 'utf-8')
  const tokensDarkCss = fs.readFileSync(TOKENS_DARK_CSS_PATH, 'utf-8')
  const tokensComfortableCss = fs.readFileSync(TOKENS_COMFORTABLE_CSS_PATH, 'utf-8')
  const tokensCompactCss = fs.readFileSync(TOKENS_COMPACT_CSS_PATH, 'utf-8')
  const tokensComponentCss = fs.readFileSync(TOKENS_COMPONENT_CSS_PATH, 'utf-8')
  const tokensIndexCss = fs.readFileSync(TOKENS_INDEX_CSS_PATH, 'utf-8')

  const declaredVars = new Map([
    ...extractDeclaredVars(tokensGlobalCss),
    ...extractDeclaredVars(tokensSystemCss),
    ...extractDeclaredVars(tokensLightCss),
    ...extractDeclaredVars(tokensComfortableCss),
    ...extractDeclaredVars(tokensComponentCss)
  ])

  it('emits atomic CSS token layers and Primer-style Light/Dark theme files', () => {
    const lightThemeVars = extractDeclaredVars(tokensLightCss)
    const darkThemeVars = extractDeclaredVars(tokensDarkCss)

    assert.ok(extractDeclaredVars(tokensGlobalCss).size > 0, 'Expected global CSS variables')
    assert.ok(extractDeclaredVars(tokensSystemCss).size > 0, 'Expected non-themed system CSS variables')
    assert.ok(lightThemeVars.size > 0, 'Expected light theme CSS variables')
    assert.ok(darkThemeVars.size > 0, 'Expected dark theme override CSS variables')
    assert.ok(extractDeclaredVars(tokensComponentCss).size > 0, 'Expected component CSS variables')

    // Compile-time breakpoints must not be emitted as runtime :root CSS custom properties
    for (const name of declaredVars.keys()) {
      assert.ok(
        !name.startsWith('--pd-system-layout-breakpoint-'),
        `Unexpected runtime breakpoint CSS variable: ${name}`
      )
    }

    // Dynamic color-mix() focus halos synthesized from org.pact.alpha using runtime opacity custom properties
    assert.match(
      tokensSystemCss,
      /--pd-system-color-border-focus-halo:\s*color-mix\(in oklch,\s*var\(--pd-system-color-border-focus\)\s*calc\(var\(--pd-system-opacity-halo\)\s*\*\s*100%\),\s*transparent\)/
    )
    assert.match(tokensLightCss, /--pd-system-opacity-halo:\s*var\(--pd-global-opacity-20\)/)
    assert.match(tokensDarkCss, /--pd-system-opacity-halo:\s*var\(--pd-global-opacity-28\)/)
    assert.match(tokensDarkCss, /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*\[data-theme=["']?system["']?\]\s*\{/)

    // Every dark override must exist in light theme and actually differ from light
    for (const [name, darkVal] of darkThemeVars.entries()) {
      assert.ok(lightThemeVars.has(name), `Dark theme defines orphan variable missing from light: ${name}`)
      assert.notEqual(darkVal, lightThemeVars.get(name), `Redundant dark override identical to light: ${name}`)
    }

    // Verify no unserialized values or raw @custom-media leak into token CSS
    assert.doesNotMatch(tokensIndexCss, /\[object Object\]|undefined|NaN|@custom-media/)
  })

  it('emits comfortable density on :root and compact as a [data-density] override of the same variables', () => {
    const comfortable = extractDeclaredVars(tokensComfortableCss)
    const compact = extractDeclaredVars(tokensCompactCss)
    assert.match(tokensComfortableCss, /^:root,\s*\[data-density="comfortable"\]\s*\{/)
    assert.match(tokensCompactCss, /^\[data-density="compact"\]\s*\{/)
    assert.ok(comfortable.has('--pd-system-size-control-md'), 'Expected control sizes in the density layer')
    assert.deepEqual([...compact.keys()].sort(), [...comfortable.keys()].sort())
    for (const name of comfortable.keys()) {
      assert.ok(!extractDeclaredVars(tokensSystemCss).has(name), `${name} must live only in the density files`)
    }
    // Compact must come after comfortable so it wins at equal specificity.
    assert.ok(tokensIndexCss.indexOf('[data-density="compact"]') > tokensIndexCss.indexOf('[data-density="comfortable"]'))
  })

  it('re-resolves mode-dependent aliases on every [data-theme] and [data-density] element so nested subtrees stay correct', () => {
    // var() resolves where a custom property is declared; descendants inherit the computed value.
    // A :root-only alias that (transitively) references a theme or density variable would freeze
    // the root mode's value inside a nested [data-theme] or [data-density] subtree.
    const themedVars = new Set([
      ...extractDeclaredVars(tokensLightCss).keys(),
      ...extractDeclaredVars(tokensComfortableCss).keys()
    ])
    const allVars = new Map([...declaredVars, ...extractDeclaredVars(tokensDarkCss)])
    const memo = new Map()
    const reachesTheme = (name, stack = new Set()) => {
      if (themedVars.has(name)) return true
      if (memo.has(name)) return memo.get(name)
      if (stack.has(name)) return false
      stack.add(name)
      const result = extractCssVarRefs(allVars.get(name) ?? '').some((ref) => reachesTheme(ref, stack))
      stack.delete(name)
      memo.set(name, result)
      return result
    }

    const splitScopes = (css) => {
      const rootOnly = css.match(/(?:^|\n):root\s*\{([^}]*)\}/)?.[1] ?? ''
      const themeScoped = css.match(/:root,\s*\[data-theme\],\s*\[data-density\]\s*\{([^}]*)\}/)?.[1] ?? ''
      return { rootOnly: extractDeclaredVars(rootOnly), themeScoped: extractDeclaredVars(themeScoped) }
    }

    for (const [file, css] of [['system.css', tokensSystemCss], ['component.css', tokensComponentCss]]) {
      const { rootOnly, themeScoped } = splitScopes(css)
      assert.ok(rootOnly.size > 0, `Expected theme-independent :root block in ${file}`)
      assert.ok(themeScoped.size > 0, `Expected ":root, [data-theme], [data-density]" block in ${file}`)
      for (const name of rootOnly.keys()) {
        assert.ok(!reachesTheme(name), `${file}: ${name} references a themed variable but is declared on :root only`)
      }
      for (const name of themeScoped.keys()) {
        assert.ok(reachesTheme(name), `${file}: ${name} is theme-scoped but never references a themed variable`)
      }
    }

    // Light values are the baseline for nested system subtrees; the dark media block overrides them.
    assert.match(tokensLightCss, /^:root,\s*\[data-theme="light"\],\s*\[data-theme="system"\]\s*\{/)
  })

  it('emits compiled theme.css, reset.css, and bundled components.css', () => {
    const themeCss = fs.readFileSync(THEME_CSS_PATH, 'utf-8')
    assert.match(themeCss, /:where\(:root,\s*\[dir=["']?ltr["']?\]\)\s*\{\s*--pd-dir:\s*1;?\s*\}/)
    assert.match(themeCss, /:where\(\[dir=["']?rtl["']?\]\)\s*\{\s*--pd-dir:\s*-1;?\s*\}/)
    assert.match(themeCss, /color-scheme:\s*light/)
    assert.match(themeCss, /color-scheme:\s*dark/)
    assert.doesNotMatch(themeCss, /--lightningcss-light/, 'Expected unused light-dark() polyfill to be excluded')
    assert.match(themeCss, /prefers-reduced-motion:\s*reduce/)
    for (const kf of ['pd-fade-in', 'pd-fade-out', 'pd-zoom-in', 'pd-zoom-out']) {
      assert.match(themeCss, new RegExp(`@keyframes ${kf}\\b`), `Expected shared @keyframes ${kf} in theme.css`)
    }

    const resetCss = fs.readFileSync(RESET_CSS_PATH, 'utf-8')
    assert.match(resetCss, /:where\(\.pd-reset\)\s*\{/)
    assert.doesNotMatch(resetCss, /&/, 'Expected Lightning CSS to flatten nested selectors in reset.css')

    const componentsCss = fs.readFileSync(COMPONENTS_CSS_PATH, 'utf-8')
    assert.match(componentsCss, /\.pd-button\s*\{/)
    assert.match(componentsCss, /\.pd-toggle-button\s*\{/)
    assert.match(componentsCss, /\.pd-toggle-button-group\s*\{/)
    assert.doesNotMatch(componentsCss, /data-tone=/, 'Expected data-tone to be retired in favor of data-color')
    assert.match(componentsCss, /\.pd-alert\s*\{[^}]*--pd-component-alert-container-radius/)
    assert.match(componentsCss, /\.pd-badge-anchor\s*\{[^}]*isolation:\s*isolate/)
    assert.match(componentsCss, /\.pd-disclosure-icon\s*\{[^}]*--pd-component-disclosure-chevron-size/)
    assert.match(componentsCss, /\.pd-disclosure-chevron\s*\{[^}]*--pd-component-disclosure-chevron-size/)
    for (const size of ['sm', 'md', 'lg']) {
      assert.match(
        componentsCss,
        new RegExp(`\\.pd-disclosure-panel:where\\(\\[data-indent="${size}"\\]\\)\\s*\\{[^}]*margin-inline-start:\\s*var\\(--pd-component-disclosure-panel-indent-${size}\\)`)
      )
    }
    assert.match(componentsCss, /scaleX\(var\(--pd-dir,\s*1\)\)/)
    assert.match(componentsCss, /\.pd-field-button\s*\{[^}]*--pd-component-field-height-md/)
    assert.match(componentsCss, /\.pd-table-cell\s*\{[^}]*--pd-component-table-row-height-md/)
    assert.match(componentsCss, /\.pd-pagination-icon\s*\{[^}]*scaleX\(var\(--pd-dir,\s*1\)\)/)
    assert.match(componentsCss, /\.pd-pagination-button\s*\{[^}]*--pd-component-button-height-sm/)
    assert.doesNotMatch(
      componentsCss,
      /--_[a-z0-9-]+/,
      'Expected zero --_* private CSS variable indirection in components.css'
    )
    assert.doesNotMatch(
      componentsCss,
      /\[data-(?:hovered|pressed|focus-visible|focus-within|disabled|selected|indeterminate|expanded|current|open)\b/,
      'Expected standard CSS pseudo-classes and WAI-ARIA attributes instead of framework-specific data-* state mirrors'
    )
    const ALLOWED_DATA_ATTRS = new Set([
      'data-active',
      'data-align',
      'data-allows-sorting',
      'data-border-width',
      'data-bordered',
      'data-closable',
      'data-collapsed',
      'data-color',
      'data-divided',
      'data-dot',
      'data-dragging',
      'data-emphasis',
      'data-empty',
      'data-entering',
      'data-even',
      'data-exiting',
      'data-focused',
      'data-gap',
      'data-grouped',
      'data-has-clear',
      'data-icon',
      'data-icon-position',
      'data-indent',
      'data-invalid',
      'data-invisible',
      'data-layer',
      'data-orientation',
      'data-outside-month',
      'data-overlap',
      'data-padding',
      'data-placeholder',
      'data-placement',
      'data-position',
      'data-radius',
      'data-resizing',
      'data-rotate',
      'data-size',
      'data-sort-direction',
      'data-stack-index',
      'data-sticky-header',
      'data-striped',
      'data-surface',
      'data-today',
      'data-truncate',
      'data-unavailable',
      'data-variant',
      'data-virtual'
    ])
    const unknownDataAttrs = [...new Set([...componentsCss.matchAll(/\[(data-[a-z0-9-]+)/g)].map((m) => m[1]))]
      .filter((attr) => !ALLOWED_DATA_ATTRS.has(attr))
    assert.deepEqual(unknownDataAttrs, [], `Unexpected non-contract data-* selectors in components.css: ${unknownDataAttrs.join(', ')}`)
    assert.match(componentsCss, /@media\s*\(forced-colors:\s*active\)/)
    assert.match(
      componentsCss,
      /@media\s*\(forced-colors:\s*active\)\s*\{[^}]*\.pd-select-trigger:where\(:focus-visible\)/,
      'Expected .pd-select-trigger:focus-visible to define a forced-colors outline fallback'
    )
    assert.match(
      componentsCss,
      /@media\s*\(forced-colors:\s*active\)\s*\{[^}]*\.pd-toast:where\(\[data-variant="solid"\]\)/,
      'Expected solid .pd-toast to define a forced-colors border fallback'
    )
    assert.match(
      componentsCss,
      /\.pd-button:where\(\[data-color="danger"\]\):where\(\[data-variant="outline"\],\s*\[data-variant="ghost"\]\):where\(:hover\)\s*\{[^}]*color:\s*var\(--pd-system-color-fg-danger-strong\)/,
      'Expected chromatic outline/ghost button hover to step text color up to fg.<role>.strong on subtle backgrounds'
    )
    assert.match(componentsCss, /\.pd-tab-panel:focus-visible\s*\{[^}]*outline:/, 'Expected .pd-tab-panel:focus-visible outline')
    assert.match(componentsCss, /\.pd-listbox:focus-visible\s*\{[^}]*outline:/, 'Expected .pd-listbox:focus-visible outline')
    assert.match(componentsCss, /@media\s*\(prefers-reduced-motion:\s*reduce\)/)
    assert.doesNotMatch(componentsCss, /@custom-media/, 'Expected Lightning CSS to compile away all @custom-media rules')
    assert.doesNotMatch(componentsCss, /:lang\(/, 'Expected RTL selectors to avoid Lightning CSS :lang() fallback')
    assert.doesNotMatch(componentsCss, /&/, 'Expected Lightning CSS to flatten nested selectors in components.css')
  })

  it('emits typography letter-spacing in em that renders the same as the DTCG rem value', () => {
    const read = (file) => JSON.parse(fs.readFileSync(path.join(TOKENS_BUILD_DIR, file), 'utf-8'))
    const { tokens } = flattenTokenFiles(
      { 'global/typography.json': read('global/typography.json'), 'system/typography.json': read('system/typography.json') },
      'light'
    )
    const systemVars = extractDeclaredVars(fs.readFileSync(TOKENS_SYSTEM_CSS_PATH, 'utf-8'))
    const toPx = (dim) => dim.value * (dim.unit === 'rem' ? 16 : 1)

    const typography = [...tokens.values()].filter((t) => t.type === 'typography' && t.path[1] === 'system')
    assert.ok(typography.length > 0, 'Expected system typography tokens')

    const problems = []
    for (const token of typography) {
      const name = `--${token.path.filter((seg) => seg !== '$root').join('-')}-letter-spacing`
      const css = systemVars.get(name)
      const resolved = resolveTokenValue(token.node.$value, tokens, [token.id])
      const fontPx = toPx(resolved.fontSize)
      const expectedPx = toPx(resolved.letterSpacing)
      const match = css?.match(/^(-?[\d.]+)em$/)
      if (token.web?.letterSpacingUnit !== 'em') {
        problems.push(`${token.id}: expected the org.pact.web letterSpacingUnit "em" hint`)
      } else if (!match) {
        problems.push(`${name}: expected an em value, got ${css}`)
      } else if (Math.abs(Number(match[1]) * fontPx - expectedPx) > 0.01) {
        problems.push(`${name}: ${css} at ${fontPx}px is ${Number(match[1]) * fontPx}px, expected ${expectedPx}px`)
      }
    }
    assert.deepEqual(problems, [])

    // A larger display/heading size must never track looser (in em) than a smaller one.
    const titles = typography
      .filter((t) => ['display', 'heading'].includes(t.path[3]))
      .map((t) => {
        const name = `--${t.path.filter((seg) => seg !== '$root').join('-')}-letter-spacing`
        const fontPx = toPx(resolveTokenValue(t.node.$value, tokens, [t.id]).fontSize)
        return { id: t.id, fontPx, em: Number.parseFloat(systemVars.get(name)) }
      })
      .sort((a, b) => a.fontPx - b.fontPx)
    const looser = titles.filter((t, i) => i > 0 && t.fontPx > titles[i - 1].fontPx && t.em > titles[i - 1].em)
    assert.deepEqual(
      looser.map((t) => `${t.id} (${t.fontPx}px, ${t.em}em)`),
      [],
      'Expected display/heading letter-spacing to tighten (or hold) as font size grows'
    )
  })

  it('expands @pd-each-color so every colored component covers its full role list', () => {
    const componentsCss = fs.readFileSync(COMPONENTS_CSS_PATH, 'utf-8')
    assert.doesNotMatch(componentsCss, /@pd-each-color|__color__/, 'Expected @pd-each-color to be fully expanded')

    const systemColor = JSON.parse(fs.readFileSync(path.join(TOKENS_BUILD_DIR, 'system/color.light.json'), 'utf-8'))
    const allRoles = Object.keys(systemColor.pd.system.color.bg).filter(
      (role) => systemColor.pd.system.color.bg[role]?.solid
    )
    const statusRoles = allRoles.filter((role) => !['neutral', 'primary', 'secondary'].includes(role))
    assert.deepEqual(statusRoles, ['info', 'success', 'warning', 'danger'])

    const expected = {
      'pd-button': allRoles,
      'pd-toggle-button': allRoles,
      'pd-badge': allRoles,
      'pd-chip': allRoles,
      'pd-alert': statusRoles,
      'pd-toast': ['neutral', ...statusRoles]
    }
    for (const [block, roles] of Object.entries(expected)) {
      const covered = new Set(
        [...componentsCss.matchAll(new RegExp(`\\.${block}(?::where\\([^)]*\\))*:where\\(\\[data-color="([a-z]+)"\\]`, 'g'))].map((m) => m[1])
      )
      const missing = roles.filter((role) => !covered.has(role))
      assert.deepEqual(missing, [], `Expected .${block} to style data-color ${missing.join(', ')}`)
    }
  })

  it('keeps component source free of literal lengths, durations and colors', () => {
    // Every length, duration and color in component CSS comes from a token. A
    // non-zero literal is allowed only on a line that says why, with a
    // `/* literal: <reason> */` comment (e.g. the 1px visually-hidden pattern).
    const LITERAL = /(?<![\w.#-])-?(?:\d*\.)?\d+(?:px|rem|em|ch|ex|ms|s)\b|#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/gi
    const ZERO = /^-?(?:0*\.)?0+(?:[a-z]+)?$/i
    const sourceDir = path.join(ROOT_DIR, 'src/components')
    const offenders = []
    for (const file of fs.readdirSync(sourceDir).filter((name) => name.endsWith('.css')).sort()) {
      const lines = fs.readFileSync(path.join(sourceDir, file), 'utf-8').split('\n')
      let inComment = false
      lines.forEach((raw, index) => {
        if (/\/\*\s*literal:\s*\S/.test(raw)) {
          return
        }
        let line = raw
        if (inComment) {
          const end = line.indexOf('*/')
          if (end === -1) {
            return
          }
          line = line.slice(end + 2)
          inComment = false
        }
        line = line.replace(/\/\*.*?\*\//g, '')
        const open = line.indexOf('/*')
        if (open !== -1) {
          line = line.slice(0, open)
          inComment = true
        }
        if (/^\s*@(?:media|custom-media)\b/.test(line)) {
          return
        }
        for (const [match] of line.matchAll(LITERAL)) {
          if (!ZERO.test(match)) {
            offenders.push(`${file}:${index + 1}  ${match}  ${raw.trim()}`)
          }
        }
      })
    }
    assert.deepEqual(offenders, [], 'Expected component CSS to use tokens (or a `/* literal: why */` comment)')
  })

  it('emits self-contained index.css (unlayered components) and opt-in layered.css', () => {
    const indexCss = fs.readFileSync(INDEX_CSS_PATH, 'utf-8')
    assert.ok(indexCss.startsWith('@layer pact.tokens, pact.theme;'), 'Expected upfront @layer order declaration in index.css')
    const tokensIdx = indexCss.indexOf('@layer pact.tokens {')
    const themeIdx = indexCss.indexOf('@layer pact.theme {')
    assert.ok(tokensIdx >= 0 && themeIdx > tokensIdx, 'Expected @layer pact.tokens before @layer pact.theme in index.css')
    assert.doesNotMatch(indexCss, /@layer pact\.components/, 'Default index.css keeps components unlayered')
    assert.doesNotMatch(indexCss, /@custom-media/)
    assert.match(indexCss, /\.pd-button\s*\{/)

    const layeredCss = fs.readFileSync(LAYERED_CSS_PATH, 'utf-8')
    assert.ok(
      layeredCss.startsWith('@layer pact.tokens, pact.theme, pact.reset, pact.components;'),
      'Expected upfront @layer order declaration in layered.css'
    )
    const lTokens = layeredCss.indexOf('@layer pact.tokens {')
    const lTheme = layeredCss.indexOf('@layer pact.theme {')
    const lReset = layeredCss.indexOf('@layer pact.reset {')
    const lComponents = layeredCss.indexOf('@layer pact.components {')
    assert.ok(
      lTokens >= 0 && lTheme > lTokens && lReset > lTheme && lComponents > lReset,
      'Expected @layer pact.tokens < pact.theme < pact.reset < pact.components in layered.css'
    )
    assert.doesNotMatch(layeredCss, /@custom-media/)
  })

  it('compiles individual per-component CSS stylesheets under build/css/components/', () => {
    const sourceDir = path.join(ROOT_DIR, 'src/components')
    const outputDir = COMPONENTS_DIR_PATH
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf-8'))
    assert.equal(pkg.exports['./css/components/*.css'], './build/css/components/*.css')
    assert.equal(pkg.exports['./css/components/*'], './build/css/components/*.css')
    const sourceFiles = fs.readdirSync(sourceDir)
      .filter((name) => name.endsWith('.css') && name !== 'index.css')
      .sort()
    const outputFiles = fs.readdirSync(outputDir)
      .filter((name) => name.endsWith('.css'))
      .sort()

    assert.deepEqual(outputFiles, sourceFiles, 'Expected 1:1 per-component compiled CSS outputs')

    const dangling = []
    for (const file of outputFiles) {
      const css = fs.readFileSync(path.join(outputDir, file), 'utf-8')
      assert.doesNotMatch(css, /@pd-each-color/, `${file} must expand @pd-each-color`)
      assert.doesNotMatch(css, /@custom-media/, `${file} must compile away @custom-media`)
      assert.doesNotMatch(css, /&/, `${file} must flatten CSS nesting`)
      for (const ref of extractCssVarRefs(css)) {
        if (ref === '--pd-dir' || ref === '--pd-badge-offset-x' || ref === '--pd-badge-offset-y') continue
        if (!declaredVars.has(ref)) dangling.push(`components/${file} -> ${ref}`)
      }
    }
    assert.deepEqual(dangling, [], `Dangling CSS variable references in per-component CSS:\n${dangling.join('\n')}`)
  })

  it('ensures every var(--pd-*) referenced in compiled CSS exists and zero component tokens are orphaned', () => {
    const resetCss = fs.readFileSync(RESET_CSS_PATH, 'utf-8')
    const componentsCss = fs.readFileSync(COMPONENTS_CSS_PATH, 'utf-8')

    const missing = []
    for (const [label, css] of [['tokens/index.css', tokensIndexCss], ['reset.css', resetCss], ['components.css', componentsCss]]) {
      for (const ref of extractCssVarRefs(css)) {
        if (ref === '--pd-dir' || ref === '--pd-badge-offset-x' || ref === '--pd-badge-offset-y') continue
        if (!declaredVars.has(ref)) {
          missing.push(`${label} -> ${ref}`)
        }
      }
    }
    assert.deepEqual(missing, [], `Dangling CSS variable references:\n${missing.join('\n')}`)

    const usedRefs = new Set([
      ...extractCssVarRefs(resetCss),
      ...extractCssVarRefs(componentsCss),
      ...extractCssVarRefs(tokensIndexCss)
    ])
    const orphans = [...declaredVars.keys()].filter(
      (name) => name.startsWith('--pd-component-') && !usedRefs.has(name)
    )
    assert.deepEqual(orphans, [], `Unused component tokens:\n${orphans.join('\n')}`)
  })

  it('exports split uno/theme.js and uno/preset.js with semantic pactTheme and opt-in preflights', async() => {
    const themeMod = await import(`${pathToFileURL(UNO_THEME_PATH).href}?t=${Date.now()}`)
    const presetMod = await import(`${pathToFileURL(UNO_PRESET_PATH).href}?t=${Date.now()}`)

    assert.ok(themeMod.pactTheme && typeof themeMod.pactTheme === 'object', 'Expected pactTheme export from uno/theme.js')
    assert.deepEqual(presetMod.pactTheme, themeMod.pactTheme, 'Expected preset.js to re-export pactTheme from theme.js')
    assert.equal(typeof presetMod.pactThemeCss, 'string', 'Expected pactThemeCss export')
    assert.equal(typeof presetMod.pactTokensCss, 'string', 'Expected pactTokensCss export')
    assert.match(presetMod.pactTokensCss, /--pd-global-color-/)
    assert.match(presetMod.pactTokensCss, /\[data-theme="dark"\]/)
    assert.equal(typeof presetMod.pactPreset, 'function', 'Expected pactPreset function export')
    assert.equal(presetMod.default, presetMod.pactPreset, 'Expected default export to equal pactPreset')

    const defaultPreset = presetMod.pactPreset()
    assert.equal(defaultPreset.name, 'pact-design')
    assert.deepEqual(defaultPreset.theme, presetMod.pactTheme)
    assert.equal(defaultPreset.preflights, undefined, 'Expected preflights to be opt-in by default')
    assert.equal(presetMod.pactPreset({ preflights: false }).preflights, undefined)

    const withThemeBool = presetMod.pactPreset({ preflights: true })
    assert.ok(Array.isArray(withThemeBool.preflights) && withThemeBool.preflights.length === 1)
    const preflightCss = withThemeBool.preflights[0].getCSS()
    assert.match(preflightCss, /color-scheme:\s*light/)
    assert.match(preflightCss, /color-scheme:\s*dark/)

    const withThemeMode = presetMod.pactPreset({ preflights: 'theme' })
    assert.equal(withThemeMode.preflights.length, 1)
    assert.equal(withThemeMode.preflights[0].getCSS(), presetMod.pactThemeCss)

    const withTokensMode = presetMod.pactPreset({ preflights: 'tokens' })
    assert.equal(withTokensMode.preflights.length, 1)
    assert.equal(withTokensMode.preflights[0].getCSS(), presetMod.pactTokensCss)

    const withAllMode = presetMod.pactPreset({ preflights: 'all' })
    assert.equal(withAllMode.preflights.length, 2)
    assert.equal(withAllMode.preflights[0].getCSS(), presetMod.pactTokensCss)
    assert.equal(withAllMode.preflights[1].getCSS(), presetMod.pactThemeCss)

    for (const slot of EXPECTED_THEME_SLOTS) {
      assert.ok(slot in presetMod.pactTheme, `Expected pactTheme.${slot} to exist`)
    }

    // Component-tier tokens are omitted from UnoCSS utility theme slots
    const missingRefs = []
    const RAW_VALUE_SLOTS = new Set(['breakpoints', 'containers'])
    for (const [slot, entries] of Object.entries(presetMod.pactTheme)) {
      for (const [key, val] of Object.entries(entries)) {
        const serialized = typeof val === 'string' ? val : JSON.stringify(val)
        assert.ok(
          !serialized.includes('--pd-component-'),
          `Expected pactTheme.${slot}.${key} to omit component-tier token reference: ${serialized}`
        )
        if (RAW_VALUE_SLOTS.has(slot)) {
          assert.match(String(val), /^\d+(\.\d+)?(px|rem|em)$/)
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
            if (!declaredVars.has(ref)) missingRefs.push(`pactTheme.${slot}.${key} -> ${ref}`)
          }
        }
      }
    }
    assert.deepEqual(missingRefs, [], `Dangling CSS variable references in pactTheme:\n${missingRefs.join('\n')}`)

    const expectedLayout = loadExpectedLayoutQueries()
    assert.deepEqual(presetMod.pactTheme.breakpoints, expectedLayout.breakpoints)
    assert.deepEqual(presetMod.pactTheme.containers, expectedLayout.containers)
    assert.equal(presetMod.pactTheme.boxShadow.focus, 'var(--pd-system-elevation-focus)')
    assert.equal(presetMod.pactTheme.opacity.halo, 'var(--pd-system-opacity-halo)')
  })

  it('generates TypeScript declarations in build/uno/theme.d.ts and build/uno/preset.d.ts', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf-8'))
    assert.deepEqual(pkg.exports['./uno/theme'], {
      types: './build/uno/theme.d.ts',
      default: './build/uno/theme.js'
    })

    const themeDts = fs.readFileSync(UNO_THEME_TYPES_PATH, 'utf-8')
    assert.ok(themeDts.includes('export type PactFontSizeValue'), 'Expected PactFontSizeValue in theme.d.ts')
    assert.ok(themeDts.includes('export interface PactTheme'), 'Expected PactTheme interface in theme.d.ts')
    assert.ok(themeDts.includes('export declare const pactTheme: PactTheme'), 'Expected pactTheme declaration in theme.d.ts')

    const presetDts = fs.readFileSync(UNO_TYPES_PATH, 'utf-8')
    assert.ok(presetDts.includes('export type { PactFontSizeValue, PactTheme }'), 'Expected PactTheme type re-export in preset.d.ts')
    assert.ok(presetDts.includes("export { pactTheme } from './theme.js'"), 'Expected pactTheme re-export in preset.d.ts')
    assert.ok(presetDts.includes("export type PactPreflightsOption = boolean | 'theme' | 'tokens' | 'all'"), 'Expected PactPreflightsOption in preset.d.ts')
    assert.ok(presetDts.includes('export interface PactPresetOptions'), 'Expected PactPresetOptions interface in preset.d.ts')
    assert.ok(presetDts.includes('export declare const pactThemeCss: string'), 'Expected pactThemeCss declaration in preset.d.ts')
    assert.ok(presetDts.includes('export declare const pactTokensCss: string'), 'Expected pactTokensCss declaration in preset.d.ts')
    assert.ok(presetDts.includes('export declare function pactPreset(options?: PactPresetOptions): PactPreset'), 'Expected pactPreset declaration in preset.d.ts')
  })

  it('emits Tailwind CSS v4 @theme and @theme inline declarations with zero collisions or dangling refs', async() => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf-8'))
    assert.equal(pkg.exports['./tailwind'], './build/tailwind/theme.css')

    const twCss = fs.readFileSync(TAILWIND_THEME_PATH, 'utf-8')
    const staticMatch = twCss.match(/@theme\s*\{([\s\S]*?)\}/)
    const inlineMatch = twCss.match(/@theme inline\s*\{([\s\S]*?)\}/)
    assert.ok(staticMatch, 'Expected static @theme block in build/tailwind/theme.css')
    assert.ok(inlineMatch, 'Expected @theme inline block in build/tailwind/theme.css')

    const expectedLayout = loadExpectedLayoutQueries()
    for (const [key, val] of Object.entries(expectedLayout.breakpoints)) {
      assert.ok(staticMatch[1].includes(`--breakpoint-${key}: ${val};`), `Expected --breakpoint-${key} in @theme`)
    }
    for (const [key, val] of Object.entries(expectedLayout.containers)) {
      assert.ok(staticMatch[1].includes(`--container-${key}: ${val};`), `Expected --container-${key} in @theme`)
    }

    const themeMod = await import(`${pathToFileURL(UNO_THEME_PATH).href}?t=${Date.now()}`)
    const decls = [...twCss.matchAll(/^\s*(--[a-z0-9-]+):\s*([^;]+);/gm)]
    assert.ok(decls.length > 0, 'Expected custom property declarations in build/tailwind/theme.css')

    const seenProps = new Set()
    const duplicates = []
    for (const [, prop] of decls) {
      if (seenProps.has(prop)) duplicates.push(prop)
      seenProps.add(prop)
    }
    assert.deepEqual(duplicates, [], `Duplicate Tailwind @theme properties:\n${duplicates.join('\n')}`)

    // Border colors use --color-border-* so keys like field/primary-subtle do not collide with background colors.
    for (const key of Object.keys(themeMod.pactTheme.borderColor)) {
      assert.ok(seenProps.has(`--color-border-${key}`), `Expected --color-border-${key} in @theme inline`)
    }
    assert.ok(seenProps.has('--color-field'), 'Expected --color-field background color in @theme inline')
    assert.ok(seenProps.has('--color-border-field'), 'Expected --color-border-field border color in @theme inline')
    assert.ok(seenProps.has('--text-body-md'), 'Expected --text-body-md in @theme inline')
    assert.ok(seenProps.has('--text-body-md--line-height'), 'Expected --text-body-md--line-height in @theme inline')
    assert.ok(seenProps.has('--text-body-md--letter-spacing'), 'Expected --text-body-md--letter-spacing in @theme inline')
    assert.ok(seenProps.has('--text-body-md--font-weight'), 'Expected --text-body-md--font-weight in @theme inline')
    assert.equal(seenProps.has('--ease-DEFAULT'), false, 'Expected UnoCSS DEFAULT sentinel to be omitted from @theme inline')
    assert.ok(seenProps.has('--ease-default'), 'Expected --ease-default in @theme inline')
    assert.ok(!twCss.includes('--pd-component-'), 'Expected component-tier tokens to be omitted from Tailwind @theme')

    const dangling = []
    for (const ref of extractCssVarRefs(inlineMatch[1])) {
      if (!declaredVars.has(ref)) dangling.push(ref)
    }
    assert.deepEqual(dangling, [], `Dangling CSS variable references in build/tailwind/theme.css:\n${dangling.join('\n')}`)
  })
})
