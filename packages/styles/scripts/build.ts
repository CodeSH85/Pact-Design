import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { bundleAsync, Features } from 'lightningcss'
import { formatUnoPreset, formatUnoThemeTypes, formatUnoTypes } from '../src/uno/preset.ts'
import { expandColorLoops } from './expand-color-loops.ts'
import { buildTokens } from './tokens.ts'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PACKAGE_DIR = path.resolve(__dirname, '..')
const BUILD_DIR = path.join(PACKAGE_DIR, 'build')
const require = createRequire(import.meta.url)

// Targets where @layer, :where(), and color-mix(in oklch, ...) are native
// while CSS nesting is flattened and vendor prefixes are emitted.
const CSS_TARGETS = {
  chrome: 111 << 16,
  firefox: 115 << 16,
  safari: (16 << 16) | (2 << 8)
}

const VIRTUAL_CUSTOM_MEDIA = '__pact_custom_media__.css'

async function compileEntry(entryPath: string, customMediaCss?: string): Promise<string> {
  const { code } = await bundleAsync({
    filename: entryPath,
    minify: false,
    targets: CSS_TARGETS,
    exclude: Features.LightDark,
    drafts: { customMedia: true },
    resolver: {
      resolve(specifier, from) {
        return customMediaCss && specifier === VIRTUAL_CUSTOM_MEDIA
          ? VIRTUAL_CUSTOM_MEDIA
          : path.resolve(path.dirname(from), specifier)
      },
      read(filePath) {
        if (customMediaCss && filePath === VIRTUAL_CUSTOM_MEDIA) return customMediaCss
        const content = expandColorLoops(fs.readFileSync(filePath, 'utf-8'), filePath)
        return customMediaCss && filePath === entryPath
          ? `@import "${VIRTUAL_CUSTOM_MEDIA}";\n${content}`
          : content
      }
    }
  })
  return Buffer.from(code).toString('utf-8').trimEnd()
}

function wrapLayer(name: string, css: string): string {
  const indented = css.split('\n').map((line) => (line ? `  ${line}` : '')).join('\n')
  return `@layer ${name} {\n${indented}\n}`
}

function writeOutputs(rootDir: string, files: Record<string, string>): void {
  fs.rmSync(rootDir, { recursive: true, force: true })
  for (const [relativePath, content] of Object.entries(files)) {
    const targetPath = path.join(rootDir, relativePath)
    fs.mkdirSync(path.dirname(targetPath), { recursive: true })
    fs.writeFileSync(targetPath, content.endsWith('\n') ? content : `${content}\n`, 'utf-8')
  }
}

export async function buildStyles(): Promise<void> {
  const tokensDir = path.resolve(
    path.dirname(require.resolve('@pact-design/tokens/global/color.json')),
    '..'
  )

  const tokens = await buildTokens(tokensDir)

  const componentsDir = path.join(PACKAGE_DIR, 'src/components')
  const componentFiles = fs.readdirSync(componentsDir)
    .filter((name) => name.endsWith('.css') && name !== 'index.css')
    .sort()

  const [themeCss, resetCss, componentsCss, perComponentEntries] = await Promise.all([
    compileEntry(path.join(PACKAGE_DIR, 'src/css/theme.css')),
    compileEntry(path.join(PACKAGE_DIR, 'src/css/reset.css')),
    compileEntry(path.join(componentsDir, 'index.css'), tokens.customMediaCss),
    Promise.all(
      componentFiles.map(async(fileName): Promise<[string, string]> => [
        `css/components/${fileName}`,
        await compileEntry(path.join(componentsDir, fileName), tokens.customMediaCss)
      ])
    )
  ])

  const tokensIndexCss = [
    tokens.globalCss,
    tokens.systemCss,
    tokens.lightThemeCss,
    tokens.darkThemeCss,
    tokens.comfortableDensityCss,
    tokens.compactDensityCss,
    tokens.componentCss
  ].join('\n\n')

  const tokensLayer = wrapLayer('pact.tokens', tokensIndexCss)
  const themeLayer = wrapLayer('pact.theme', themeCss)

  const indexCss = [
    '@layer pact.tokens, pact.theme;',
    tokensLayer,
    themeLayer,
    resetCss,
    componentsCss
  ].join('\n\n')

  const layeredCss = [
    '@layer pact.tokens, pact.theme, pact.reset, pact.components;',
    tokensLayer,
    themeLayer,
    wrapLayer('pact.reset', resetCss),
    wrapLayer('pact.components', componentsCss)
  ].join('\n\n')

  writeOutputs(BUILD_DIR, {
    'css/tokens/global.css': tokens.globalCss,
    'css/tokens/system.css': tokens.systemCss,
    'css/tokens/themes/light.css': tokens.lightThemeCss,
    'css/tokens/themes/dark.css': tokens.darkThemeCss,
    'css/tokens/densities/comfortable.css': tokens.comfortableDensityCss,
    'css/tokens/densities/compact.css': tokens.compactDensityCss,
    'css/tokens/component.css': tokens.componentCss,
    'css/tokens/index.css': tokensIndexCss,
    'css/theme.css': themeCss,
    'css/reset.css': resetCss,
    'css/components.css': componentsCss,
    ...Object.fromEntries(perComponentEntries),
    'css/index.css': indexCss,
    'css/layered.css': layeredCss,
    'uno/theme.js': tokens.unoThemeJs,
    'uno/theme.d.ts': formatUnoThemeTypes(),
    'uno/preset.js': formatUnoPreset(themeCss, tokensIndexCss),
    'uno/preset.d.ts': formatUnoTypes(),
    'tailwind/theme.css': tokens.tailwindThemeCss
  })

  const localTsc = path.join(PACKAGE_DIR, 'node_modules/.bin/tsc')
  const workspaceTsc = path.resolve(PACKAGE_DIR, '../../node_modules/.bin/tsc')
  const tscBin = fs.existsSync(localTsc) ? localTsc : fs.existsSync(workspaceTsc) ? workspaceTsc : 'tsc'
  execFileSync(tscBin, ['-p', path.join(PACKAGE_DIR, 'tsconfig.build.json')], {
    cwd: PACKAGE_DIR,
    stdio: 'inherit'
  })

  const cliPath = path.join(BUILD_DIR, 'lib/cli/pact-theme.js')
  if (fs.existsSync(cliPath)) {
    fs.chmodSync(cliPath, 0o755)
  }
}

await buildStyles()
