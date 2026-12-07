import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { bundle, Features, transform } from 'lightningcss'
import type { Dictionary } from 'style-dictionary/types'
import { formatUnoPreset, formatUnoTheme, formatUnoTypes } from '../src/uno/preset.ts'
import type { TokenMetaEntry } from '../src/uno/rules.ts'
import { buildTokenCssBundle } from './formats/css.ts'
import { formatCustomMedia } from './formats/custom-media.ts'
import { loadTokenDictionaries } from './sd.config.ts'
import { getTokenType, getTokenValue } from './transforms/dtcg.ts'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PACKAGE_DIR = path.resolve(__dirname, '..')
const BUILD_DIR = path.join(PACKAGE_DIR, 'build')
const require = createRequire(import.meta.url)

/**
 * Browser targets where @layer, :where(), and color-mix(in oklch, ...) are natively supported
 * while CSS nesting is flattened to standard selectors and vendor prefixes are emitted.
 */
const CSS_TARGETS = {
  chrome: 111 << 16,
  firefox: 115 << 16,
  safari: (16 << 16) | (2 << 8)
}

function compileCss(css: string, filename: string): string {
  const { code } = transform({
    filename,
    code: Buffer.from(css, 'utf-8'),
    minify: false,
    targets: CSS_TARGETS,
    exclude: Features.LightDark,
    drafts: {
      customMedia: true
    }
  })
  return Buffer.from(code).toString('utf-8').trimEnd()
}

function bundleCssFile(entryPath: string, customMediaCss = ''): string {
  const { code } = bundle({
    filename: entryPath,
    minify: false,
    targets: CSS_TARGETS,
    exclude: Features.LightDark,
    drafts: {
      customMedia: true
    }
  })
  const raw = Buffer.from(code).toString('utf-8')
  return compileCss(customMediaCss ? `${customMediaCss}\n${raw}` : raw, entryPath)
}

function dictionaryToMeta(dictionary: Dictionary): TokenMetaEntry[] {
  return dictionary.allTokens.map((token) => {
    const $type = getTokenType(token)
    const rawValue = getTokenValue(token)
    const value = typeof rawValue === 'string' || typeof rawValue === 'number'
      ? String(rawValue)
      : undefined
    const tokenPath = token.path.filter((seg) => seg !== '$root')
    const entry: TokenMetaEntry = { name: token.name, path: tokenPath }
    if ($type) entry.$type = $type
    if (value !== undefined) entry.value = value
    return entry
  })
}

export async function buildStyles(): Promise<void> {
  const tokensBuildDir = path.resolve(
    path.dirname(require.resolve('@pact-design/tokens/global/color.json')),
    '..'
  )
  const themeCssPath = path.join(PACKAGE_DIR, 'src/css/theme.css')
  const resetCssPath = path.join(PACKAGE_DIR, 'src/css/reset.css')
  const componentsIndexPath = path.join(PACKAGE_DIR, 'src/components/index.css')

  const { lightDictionary, darkDictionary } = await loadTokenDictionaries(tokensBuildDir)

  const tokenCss = buildTokenCssBundle(lightDictionary, darkDictionary)
  const internalCustomMediaCss = formatCustomMedia(lightDictionary)
  const rawThemeCss = fs.readFileSync(themeCssPath, 'utf-8').trim()

  const compiledTokensGlobal = compileCss(tokenCss.globalCss, 'tokens/global.css')
  const compiledTokensSystem = compileCss(tokenCss.systemCss, 'tokens/system.css')
  const compiledTokensLight = compileCss(tokenCss.lightThemeCss, 'tokens/themes/light.css')
  const compiledTokensDark = compileCss(tokenCss.darkThemeCss, 'tokens/themes/dark.css')
  const compiledTokensComponent = compileCss(tokenCss.componentCss, 'tokens/component.css')
  const compiledTokensIndex = compileCss(tokenCss.indexCss, 'tokens/index.css')

  const compiledThemeCss = compileCss(rawThemeCss, 'theme.css')
  const compiledResetCss = bundleCssFile(resetCssPath)
  const compiledComponentsCss = bundleCssFile(componentsIndexPath, internalCustomMediaCss)

  const indexRaw = [
    '@layer pact.tokens, pact.theme;',
    `@layer pact.tokens {\n${tokenCss.indexCss}\n}`,
    `@layer pact.theme {\n${rawThemeCss}\n}`,
    compiledResetCss,
    compiledComponentsCss
  ].join('\n')
  const compiledIndexCss = compileCss(indexRaw, 'index.css')

  const layeredRaw = [
    '@layer pact.tokens, pact.theme, pact.reset, pact.components;',
    `@layer pact.tokens {\n${tokenCss.indexCss}\n}`,
    `@layer pact.theme {\n${rawThemeCss}\n}`,
    `@layer pact.reset {\n${compiledResetCss}\n}`,
    `@layer pact.components {\n${compiledComponentsCss}\n}`
  ].join('\n')
  const compiledLayeredCss = compileCss(layeredRaw, 'layered.css')

  fs.rmSync(BUILD_DIR, { recursive: true, force: true })

  const cssBuildDir = path.join(BUILD_DIR, 'css')
  const cssTokensBuildDir = path.join(cssBuildDir, 'tokens')
  const cssThemesBuildDir = path.join(cssTokensBuildDir, 'themes')
  const unoBuildDir = path.join(BUILD_DIR, 'uno')

  fs.mkdirSync(cssThemesBuildDir, { recursive: true })
  fs.mkdirSync(unoBuildDir, { recursive: true })

  fs.writeFileSync(path.join(cssTokensBuildDir, 'global.css'), `${compiledTokensGlobal}\n`, 'utf-8')
  fs.writeFileSync(path.join(cssTokensBuildDir, 'system.css'), `${compiledTokensSystem}\n`, 'utf-8')
  fs.writeFileSync(path.join(cssThemesBuildDir, 'light.css'), `${compiledTokensLight}\n`, 'utf-8')
  fs.writeFileSync(path.join(cssThemesBuildDir, 'dark.css'), `${compiledTokensDark}\n`, 'utf-8')
  fs.writeFileSync(path.join(cssTokensBuildDir, 'component.css'), `${compiledTokensComponent}\n`, 'utf-8')
  fs.writeFileSync(path.join(cssTokensBuildDir, 'index.css'), `${compiledTokensIndex}\n`, 'utf-8')

  fs.writeFileSync(path.join(cssBuildDir, 'theme.css'), `${compiledThemeCss}\n`, 'utf-8')
  fs.writeFileSync(path.join(cssBuildDir, 'reset.css'), `${compiledResetCss}\n`, 'utf-8')
  fs.writeFileSync(path.join(cssBuildDir, 'components.css'), `${compiledComponentsCss}\n`, 'utf-8')
  fs.writeFileSync(path.join(cssBuildDir, 'index.css'), `${compiledIndexCss}\n`, 'utf-8')
  fs.writeFileSync(path.join(cssBuildDir, 'layered.css'), `${compiledLayeredCss}\n`, 'utf-8')

  const tokenMeta = dictionaryToMeta(lightDictionary)
  fs.writeFileSync(path.join(unoBuildDir, 'theme.js'), formatUnoTheme(tokenMeta), 'utf-8')
  fs.writeFileSync(path.join(unoBuildDir, 'preset.js'), formatUnoPreset(compiledThemeCss), 'utf-8')
  fs.writeFileSync(path.join(unoBuildDir, 'preset.d.ts'), formatUnoTypes(), 'utf-8')
}

await buildStyles()
