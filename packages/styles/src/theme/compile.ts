import StyleDictionary from 'style-dictionary'
import type { Config, PreprocessedTokens, TransformedToken } from 'style-dictionary/types'
import { formattedVariables } from 'style-dictionary/utils'
import { colorValueToCss } from '@pact-design/tokens/utils/color.js'
import { toKebabCase } from '@pact-design/tokens/utils/helper.js'
import {
  dimensionToCss,
  dimensionToPx,
  getDensityFromPath,
  getThemeFromPath,
  letterSpacingToEm,
  mergeWebExtension,
  parseDimension,
  parseTokenRef,
  TYPOGRAPHY_PROPS
} from '@pact-design/tokens/utils/token.js'
import type { WebExtension } from '@pact-design/tokens/utils/token.js'
import { extractUnoTheme, formatUnoTheme } from '../uno/preset.ts'
import type { TokenMetaEntry } from '../uno/rules.ts'
import { formatTailwindThemeCss } from '../tailwind/theme.ts'
import { loadDefaultTokenFiles, resolveDefaultTokensDir, resolveThemeTokens, type TokenFileMap } from './resolve.ts'
import type { CompiledThemeResult, PactThemeConfig, TokenTree } from './types.ts'

// Style Dictionary v5's createPropertyFormatter leaves `$` unescaped in RegExp when
// matching `{...$root}` references; normalizing `$root` -> `__root__` in preprocessing
// lets the built-in `css/variables` format resolve every reference natively.
const ROOT_SEG = '__root__'

const rewriteRootRefs = (value: unknown): unknown =>
  typeof value === 'string' ? value.replace(/\.\$root\}/g, `.${ROOT_SEG}}`) : value

type WebHints = WebExtension | undefined

function resolveRawRef(root: unknown, value: unknown, seen: string[] = []): unknown {
  const ref = parseTokenRef(value)
  if (!ref) return value
  if (seen.includes(ref)) throw new Error(`Circular reference: ${[...seen, ref].join(' -> ')}`)
  let node: unknown = root
  for (const seg of ref.split('.')) node = (node as Record<string, unknown> | undefined)?.[seg]
  if (!node || typeof node !== 'object' || !('$value' in node)) {
    throw new Error(`Unresolved token reference {${ref}}`)
  }
  return resolveRawRef(root, (node as { $value: unknown }).$value, [...seen, ref])
}

function prepareDtcgTree(
  node: unknown,
  currentPath: string[] = [],
  root: unknown = node,
  inheritedWeb: WebHints = undefined
): unknown {
  if (!node || typeof node !== 'object' || Array.isArray(node)) return node

  const record = node as Record<string, unknown>
  const web = mergeWebExtension(inheritedWeb, record) as WebHints
  if ('$value' in record) {
    const type = record.$type as string | undefined
    const rawVal = record.$value
    const extensions = record.$extensions as Record<string, unknown> | undefined
    const alpha = extensions?.['org.pact.alpha']

    if (type === 'color' && alpha !== undefined) {
      const colorExpr = String(rewriteRootRefs(rawVal))
      const pctExpr = parseTokenRef(alpha)
        ? `calc(${String(rewriteRootRefs(alpha))} * 100%)`
        : `${Math.round(Number(alpha) * 100)}%`
      return {
        ...record,
        $type: 'string',
        $value: `color-mix(in oklch, ${colorExpr} ${pctExpr}, transparent)`
      }
    }

    if (type === 'typography') {
      const basePath = currentPath.join('.')
      const alias = parseTokenRef(rawVal)
      const meta = { filePath: record.filePath, isSource: record.isSource }
      const expanded: Record<string, unknown> = {}

      const composite = rawVal as Record<string, unknown> | undefined
      const letterSpacingEm = !alias && web?.letterSpacingUnit === 'em' && composite?.letterSpacing !== undefined
        ? letterSpacingToEm(resolveRawRef(root, composite.letterSpacing), resolveRawRef(root, composite.fontSize))
        : undefined

      for (const [prop, spec] of Object.entries(TYPOGRAPHY_PROPS)) {
        if (prop === 'letterSpacing' && letterSpacingEm !== undefined) {
          expanded[spec.css] = {
            ...meta,
            $value: letterSpacingEm,
            $type: 'string',
            $extensions: { 'org.pact.generated': true }
          }
          continue
        }
        const subVal = alias
          ? `{${String(rewriteRootRefs(alias))}.${spec.css}}`
          : composite?.[prop]
        if (subVal !== undefined) {
          expanded[spec.css] = {
            ...meta,
            $value: rewriteRootRefs(subVal),
            $type: spec.type,
            $extensions: { 'org.pact.generated': true }
          }
        }
      }

      expanded[ROOT_SEG] = {
        ...meta,
        $value: `{${basePath}.font-weight} {${basePath}.font-size}/{${basePath}.line-height} {${basePath}.font-family}`,
        $type: 'typography'
      }
      return expanded
    }

    const nextVal = rawVal && typeof rawVal === 'object' && !Array.isArray(rawVal)
      ? Object.fromEntries(
        Object.entries(rawVal as Record<string, unknown>).map(([k, v]) => [k, rewriteRootRefs(v)])
      )
      : rewriteRootRefs(rawVal)
    return { ...record, $value: nextVal }
  }

  const out: Record<string, unknown> = {}
  for (const [key, child] of Object.entries(record)) {
    if (key.startsWith('$') && key !== '$root') {
      out[key] = child
      continue
    }
    const nextKey = key === '$root' ? ROOT_SEG : key
    out[nextKey] = prepareDtcgTree(child, [...currentPath, nextKey], root, web)
  }
  return out
}

function sortNumericScales(a: TransformedToken, b: TransformedToken): number {
  if (a.path.length !== b.path.length || a.path.length <= 1) return 0
  const sameParent = a.path.slice(0, -1).every((seg, i) => seg === b.path[i])
  if (!sameParent) return 0
  const aKey = a.path[a.path.length - 1]
  const bKey = b.path[b.path.length - 1]
  return /^\d+$/.test(aKey) && /^\d+$/.test(bKey) ? Number(aKey) - Number(bKey) : 0
}

const isThemed = (token: TransformedToken): boolean =>
  Boolean(token.filePath?.endsWith('.light.json') || token.filePath?.endsWith('.dark.json'))

const isDensity = (token: TransformedToken): boolean =>
  Boolean(token.filePath?.endsWith('.comfortable.json') || token.filePath?.endsWith('.compact.json'))

const isModeScoped = (token: TransformedToken): boolean => isThemed(token) || isDensity(token)

const MODE_SCOPE_SELECTOR = ':root, [data-theme], [data-density]'
const LIGHT_THEME_SELECTOR = ':root, [data-theme="light"], [data-theme="system"]'
const COMFORTABLE_DENSITY_SELECTOR = ':root, [data-density="comfortable"]'
const COMPACT_DENSITY_SELECTOR = '[data-density="compact"]'
const REF_PATTERN = /\{([^{}]+)\}/g

function collectModeDependentNames(tokens: TransformedToken[]): Set<string> {
  const byPath = new Map(tokens.map((token) => [token.path.join('.'), token]))
  const memo = new Map<string, boolean>()

  const visit = (token: TransformedToken, stack: Set<string>): boolean => {
    const key = token.path.join('.')
    const cached = memo.get(key)
    if (cached !== undefined) return cached
    if (stack.has(key)) return false
    stack.add(key)

    let dependent = isModeScoped(token)
    if (!dependent) {
      const raw = JSON.stringify(token.original?.$value ?? token.$value ?? '')
      for (const [, ref] of raw.matchAll(REF_PATTERN)) {
        const target = byPath.get(ref)
        if (target && visit(target, stack)) {
          dependent = true
          break
        }
      }
    }

    stack.delete(key)
    memo.set(key, dependent)
    return dependent
  }

  return new Set(tokens.filter((token) => visit(token, new Set())).map((token) => token.name))
}

const isBreakpoint = (token: TransformedToken): boolean => {
  const path = token.path.filter((seg) => seg !== ROOT_SEG)
  return path[0] === 'pd' && path[1] === 'system' && path[2] === 'layout' && path[3] === 'breakpoint'
}

const isGeneratedSubtoken = (token: TransformedToken): boolean =>
  Boolean((token.$extensions as Record<string, unknown> | undefined)?.['org.pact.generated'])

function extractTokenMeta(tokens: TransformedToken[]): TokenMetaEntry[] {
  return [...tokens]
    .filter((token) => !isGeneratedSubtoken(token))
    .sort(sortNumericScales)
    .map((token) => {
      const entry: TokenMetaEntry = {
        name: token.name,
        path: token.path.filter((seg) => seg !== ROOT_SEG)
      }
      if (token.$type) entry.$type = token.$type
      if (typeof token.$value === 'string' || typeof token.$value === 'number') {
        entry.value = String(token.$value)
      }
      return entry
    })
}

const CSS_TRANSFORMS = [
  'attribute/cti',
  'name/dtcg-kebab',
  'size/rem',
  'fontFamily/css',
  'cubicBezier/css',
  'shadow/css/shorthand',
  'dtcg/color/oklch',
  'dtcg/duration/css'
]

const SHARED_HOOKS: Config['hooks'] = {
  preprocessors: {
    'dtcg/prepare': (dict) => prepareDtcgTree(dict) as PreprocessedTokens
  },
  transforms: {
    'name/dtcg-kebab': {
      type: 'name',
      transform: (token) => token.path.filter((seg) => seg !== ROOT_SEG).map(toKebabCase).join('-')
    },
    'dtcg/color/oklch': {
      type: 'value',
      transitive: true,
      filter: (token) => token.$type === 'color',
      transform: (token) => colorValueToCss(token.$value)
    },
    'dtcg/duration/css': {
      type: 'value',
      transitive: true,
      filter: (token) => token.$type === 'duration',
      transform: (token) => dimensionToCss(token.$value)
    }
  },
  formats: {
    'css/theme-scoped-variables': ({ dictionary, options }) => {
      const modeDependent = collectModeDependentNames(dictionary.unfilteredAllTokens ?? dictionary.allTokens)
      const rootSelector = (options.rootSelector as string | undefined) ?? ':root'
      const modeSelector = (options.modeSelector as string | undefined) ?? MODE_SCOPE_SELECTOR
      const block = (selector: string, allTokens: TransformedToken[]): string => {
        if (allTokens.length === 0) return ''
        const vars = formattedVariables({
          format: 'css',
          dictionary: { ...dictionary, allTokens },
          usesDtcg: true,
          outputReferences: true,
          sort: sortNumericScales
        })
        return `${selector} {\n${vars}\n}`
      }

      return [
        block(rootSelector, dictionary.allTokens.filter((token) => !modeDependent.has(token.name))),
        block(modeSelector, dictionary.allTokens.filter((token) => modeDependent.has(token.name)))
      ].filter(Boolean).join('\n\n') + '\n'
    },
    'css/dark-theme': ({ dictionary, options }) => {
      const lightLineSet = (options.lightLineSet as Set<string> | undefined) ?? new Set<string>()
      const darkSelector = (options.darkSelector as string | undefined) ?? '[data-theme="dark"]'
      const systemSelector = (options.systemSelector as string | undefined) ?? '[data-theme="system"]'
      const vars = formattedVariables({
        format: 'css',
        dictionary,
        usesDtcg: true,
        outputReferences: true,
        sort: sortNumericScales
      })
        .split('\n')
        .filter((line) => line && !lightLineSet.has(line.trim()))

      if (vars.length === 0) return ''

      return [
        `${darkSelector} {\n${vars.join('\n')}\n}`,
        `@media (prefers-color-scheme: dark) {\n  ${systemSelector} {\n${vars.map((line) => `  ${line}`).join('\n')}\n  }\n}`
      ].join('\n\n')
    },
    'css/custom-media': ({ dictionary }) => {
      const entries = dictionary.allTokens.map((token) => {
        const key = token.path.filter((seg) => seg !== ROOT_SEG).slice(4).join('-')
        const css = String(token.$value ?? '').trim()
        const px = dimensionToPx(parseDimension(css))
        if (!key || !css || px === null) {
          throw new Error(`Invalid layout.breakpoint token "${token.path.join('.')}": "${css}"`)
        }
        return { key, css, px }
      }).sort((a, b) => a.px - b.px)

      return [
        ...entries.map(({ key, css }) => `@custom-media --pd-breakpoint-${key} (min-width: ${css});`),
        ...entries.map(({ key, px }) => `@custom-media --pd-breakpoint-${key}-down (max-width: ${Number((px - 0.02).toFixed(2))}px);`)
      ].join('\n')
    },
    'uno/theme': ({ dictionary }) => formatUnoTheme(extractTokenMeta(dictionary.allTokens)),
    'tailwind/theme': ({ dictionary }) => formatTailwindThemeCss(extractUnoTheme(extractTokenMeta(dictionary.allTokens)))
  }
}

const CSS_VAR_OPTIONS = {
  outputReferences: true,
  showFileHeader: false,
  sort: sortNumericScales
}

export interface TokenBuildResult {
  globalCss: string
  systemCss: string
  lightThemeCss: string
  darkThemeCss: string
  comfortableDensityCss: string
  compactDensityCss: string
  componentCss: string
  customMediaCss: string
  unoThemeJs: string
  tailwindThemeCss: string
}

function tagFilePath(node: unknown, filePath: string): unknown {
  if (!node || typeof node !== 'object' || Array.isArray(node)) return node
  const record = node as TokenTree
  if ('$value' in record) {
    return { ...record, filePath }
  }
  const out: TokenTree = {}
  for (const [k, v] of Object.entries(record)) {
    out[k] = k === '$root' || !k.startsWith('$') ? tagFilePath(v, filePath) : v
  }
  return out
}

function mergeTokenTrees(target: TokenTree, source: TokenTree): TokenTree {
  for (const [key, value] of Object.entries(source)) {
    const existing = target[key]
    const isGroup = (v: unknown): v is TokenTree =>
      Boolean(v) && typeof v === 'object' && !Array.isArray(v) && !('$value' in (v as TokenTree))
    if (isGroup(existing) && isGroup(value)) {
      mergeTokenTrees(existing, value)
    } else {
      target[key] = value
    }
  }
  return target
}

function combineFilesForMode(
  files: TokenFileMap,
  theme: 'light' | 'dark',
  density: 'comfortable' | 'compact'
): PreprocessedTokens {
  const combined: TokenTree = {}
  for (const [filePath, tree] of Object.entries(files)) {
    const fileTheme = getThemeFromPath(filePath)
    const fileDensity = getDensityFromPath(filePath)
    if (fileTheme !== null && fileTheme !== theme) continue
    if (fileDensity !== null && fileDensity !== density) continue
    mergeTokenTrees(combined, tagFilePath(tree, filePath) as TokenTree)
  }
  return combined as PreprocessedTokens
}

interface BuildSelectors {
  globalSelector: string
  systemRootSelector: string
  systemModeSelector: string
  lightSelector: string
  darkSelector: string
  darkSystemSelector: string
}

function selectorsForScope(scope?: string): BuildSelectors {
  if (!scope) {
    return {
      globalSelector: ':root',
      systemRootSelector: ':root',
      systemModeSelector: MODE_SCOPE_SELECTOR,
      lightSelector: LIGHT_THEME_SELECTOR,
      darkSelector: '[data-theme="dark"]',
      darkSystemSelector: '[data-theme="system"]'
    }
  }
  return {
    globalSelector: scope,
    systemRootSelector: scope,
    systemModeSelector: `${scope}, ${scope} [data-theme], ${scope} [data-density]`,
    lightSelector: `${scope}, ${scope}[data-theme="light"], ${scope} [data-theme="light"], ${scope}[data-theme="system"], ${scope} [data-theme="system"]`,
    darkSelector: `${scope}[data-theme="dark"], ${scope} [data-theme="dark"]`,
    darkSystemSelector: `${scope}[data-theme="system"], ${scope} [data-theme="system"]`
  }
}

export async function buildTokensFromFiles(
  files: TokenFileMap,
  scope?: string
): Promise<TokenBuildResult> {
  const sel = selectorsForScope(scope)

  const lightSd = new StyleDictionary({
    usesDtcg: true,
    log: { verbosity: 'silent' },
    preprocessors: ['dtcg/prepare'],
    tokens: combineFilesForMode(files, 'light', 'comfortable'),
    hooks: SHARED_HOOKS,
    platforms: {
      css: {
        transforms: CSS_TRANSFORMS,
        files: [
          {
            destination: 'global.css',
            format: 'css/variables',
            filter: (t) => t.path[1] === 'global',
            options: { ...CSS_VAR_OPTIONS, selector: sel.globalSelector }
          },
          {
            destination: 'system.css',
            format: 'css/theme-scoped-variables',
            filter: (t) => t.path[1] === 'system' && !isModeScoped(t) && !isBreakpoint(t),
            options: {
              rootSelector: sel.systemRootSelector,
              modeSelector: sel.systemModeSelector
            }
          },
          {
            destination: 'light.css',
            format: 'css/variables',
            filter: (t) => (t.path[1] === 'system' || t.path[1] === 'component') && isThemed(t),
            options: { ...CSS_VAR_OPTIONS, selector: sel.lightSelector }
          },
          {
            destination: 'comfortable.css',
            format: 'css/variables',
            filter: isDensity,
            options: { ...CSS_VAR_OPTIONS, selector: COMFORTABLE_DENSITY_SELECTOR }
          },
          {
            destination: 'component.css',
            format: 'css/theme-scoped-variables',
            filter: (t) => t.path[1] === 'component' && !isModeScoped(t)
          },
          {
            destination: 'custom-media.css',
            format: 'css/custom-media',
            filter: isBreakpoint
          },
          {
            destination: 'uno-theme.js',
            format: 'uno/theme'
          },
          {
            destination: 'tailwind-theme.css',
            format: 'tailwind/theme'
          }
        ]
      }
    }
  })

  const lightOutputs: Record<string, string> = Object.fromEntries(
    (await lightSd.formatPlatform('css')).map((f) => [f.destination ?? '', String(f.output).trimEnd()])
  )
  // For scoped multi-theme builds we keep all dark declarations so variables that become
  // identical between light and dark (e.g. bright solid primary) still override base [data-theme="dark"].
  const lightLineSet = scope
    ? new Set<string>()
    : new Set(lightOutputs['light.css'].split('\n').map((line) => line.trim()))

  const darkSd = new StyleDictionary({
    usesDtcg: true,
    log: { verbosity: 'silent' },
    preprocessors: ['dtcg/prepare'],
    tokens: combineFilesForMode(files, 'dark', 'comfortable'),
    hooks: SHARED_HOOKS,
    platforms: {
      css: {
        transforms: CSS_TRANSFORMS,
        files: [
          {
            destination: 'dark.css',
            format: 'css/dark-theme',
            filter: (t) => (t.path[1] === 'system' || t.path[1] === 'component') && isThemed(t),
            options: {
              lightLineSet,
              darkSelector: sel.darkSelector,
              systemSelector: sel.darkSystemSelector
            }
          }
        ]
      }
    }
  })

  const [{ output: darkOutput }] = await darkSd.formatPlatform('css')

  const compactSd = new StyleDictionary({
    usesDtcg: true,
    log: { verbosity: 'silent' },
    preprocessors: ['dtcg/prepare'],
    tokens: combineFilesForMode(files, 'light', 'compact'),
    hooks: SHARED_HOOKS,
    platforms: {
      css: {
        transforms: CSS_TRANSFORMS,
        files: [
          {
            destination: 'compact.css',
            format: 'css/variables',
            filter: isDensity,
            options: { ...CSS_VAR_OPTIONS, selector: COMPACT_DENSITY_SELECTOR }
          }
        ]
      }
    }
  })

  const [{ output: compactOutput }] = await compactSd.formatPlatform('css')

  return {
    globalCss: lightOutputs['global.css'],
    systemCss: lightOutputs['system.css'],
    lightThemeCss: lightOutputs['light.css'],
    darkThemeCss: String(darkOutput).trimEnd(),
    comfortableDensityCss: lightOutputs['comfortable.css'],
    compactDensityCss: String(compactOutput).trimEnd(),
    componentCss: lightOutputs['component.css'],
    customMediaCss: lightOutputs['custom-media.css'],
    unoThemeJs: `${lightOutputs['uno-theme.js']}\n`,
    tailwindThemeCss: lightOutputs['tailwind-theme.css']
  }
}

function parseDeclarationLines(css: string): Map<string, string> {
  const vars = new Map<string, string>()
  const re = /^\s*(--pd-[a-z0-9-]+):\s*([^;]+);/gm
  let match: RegExpExecArray | null
  while ((match = re.exec(css)) !== null) {
    vars.set(match[1], match[2].trim())
  }
  return vars
}

function filterChangedDeclarations(css: string, baseline: Map<string, string>): string {
  const lines = css.split('\n')
  const out: string[] = []
  let insideRule = false
  let ruleHeader = ''
  let ruleLines: string[] = []
  let mediaHeader: string | null = null
  let mediaInnerHeader = ''
  let mediaRuleLines: string[] = []

  const flushRule = () => {
    if (ruleLines.length > 0) {
      out.push(ruleHeader, ...ruleLines, '}')
    }
    insideRule = false
    ruleHeader = ''
    ruleLines = []
  }

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) continue

    if (trimmed.startsWith('@media')) {
      mediaHeader = line
      continue
    }

    if (mediaHeader !== null) {
      if (trimmed.endsWith('{')) {
        mediaInnerHeader = line
        mediaRuleLines = []
      } else if (trimmed === '}') {
        if (mediaInnerHeader) {
          if (mediaRuleLines.length > 0) {
            out.push(mediaHeader, mediaInnerHeader, ...mediaRuleLines, '  }', '}')
          }
          mediaInnerHeader = ''
          mediaRuleLines = []
        } else {
          mediaHeader = null
        }
      } else {
        const m = trimmed.match(/^(--pd-[a-z0-9-]+):\s*([^;]+);$/)
        if (!m || baseline.get(m[1]) !== m[2].trim()) {
          mediaRuleLines.push(line)
        }
      }
      continue
    }

    if (trimmed.endsWith('{')) {
      insideRule = true
      ruleHeader = line
      ruleLines = []
    } else if (trimmed === '}') {
      flushRule()
    } else if (insideRule) {
      const m = trimmed.match(/^(--pd-[a-z0-9-]+):\s*([^;]+);$/)
      if (!m || baseline.get(m[1]) !== m[2].trim()) {
        ruleLines.push(line)
      }
    }
  }

  return out.join('\n')
}

function wrapLayer(name: string, css: string): string {
  if (!css.trim()) return ''
  const indented = css.split('\n').map((line) => (line ? `  ${line}` : '')).join('\n')
  return `@layer ${name} {\n${indented}\n}`
}

let defaultBaselinePromise: Promise<TokenBuildResult> | null = null

function getDefaultBaseline(tokensDir: string): Promise<TokenBuildResult> {
  if (!defaultBaselinePromise) {
    defaultBaselinePromise = buildTokensFromFiles(loadDefaultTokenFiles(tokensDir))
  }
  return defaultBaselinePromise
}

/**
 * Compiles a build-time Pact Design theme configuration into CSS custom properties.
 * When `scope` is set (e.g. `[data-brand="ocean"]`), only declarations differing from the
 * default theme are emitted so multiple pre-compiled themes stay minimal and composable.
 */
export async function compileTheme(
  config: PactThemeConfig,
  tokensDir = resolveDefaultTokensDir()
): Promise<CompiledThemeResult> {
  const { files, audit } = resolveThemeTokens(config, tokensDir)
  const built = await buildTokensFromFiles(files, config.scope)

  let globalCss = built.globalCss
  let systemCss = built.systemCss
  let lightCss = built.lightThemeCss
  let darkCss = built.darkThemeCss

  if (config.scope) {
    const baseline = await getDefaultBaseline(tokensDir)
    const baselineGlobalVars = parseDeclarationLines(baseline.globalCss)
    const baselineSystemVars = parseDeclarationLines(baseline.systemCss)
    const baselineLightVars = parseDeclarationLines(baseline.lightThemeCss)
    const baselineDarkVars = parseDeclarationLines(baseline.darkThemeCss)
    const baselineLightEffective = new Map([...baselineSystemVars, ...baselineLightVars])
    const baselineDarkEffective = new Map([...baselineSystemVars, ...baselineLightVars, ...baselineDarkVars])

    globalCss = filterChangedDeclarations(globalCss, baselineGlobalVars)
    systemCss = filterChangedDeclarations(systemCss, baselineSystemVars)
    lightCss = filterChangedDeclarations(lightCss, baselineLightEffective)
    darkCss = filterChangedDeclarations(darkCss, baselineDarkEffective)
  }

  const combined = [globalCss, systemCss, lightCss, darkCss].filter(Boolean).join('\n\n')
  const css = config.layered ? wrapLayer('pact.tokens', combined) : combined

  return {
    css: css ? `${css}\n` : '',
    globalCss,
    systemCss,
    lightCss,
    darkCss,
    audit
  }
}
