import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { auditColorTokens, type ColorAuditResult } from '@pact-design/tokens/utils/audit.js'
import { colorValueToOklch, oklchToHex, oklchToRgb } from '@pact-design/tokens/utils/color.js'
import { evaluateContrast } from '@pact-design/tokens/utils/contrast.js'
import { toKebabCase } from '@pact-design/tokens/utils/helper.js'
import type {
  BuiltinColorScale,
  ChromaticStepKey,
  CustomChromaticScale,
  CustomNeutralScale,
  NeutralStepKey,
  PactThemeConfig,
  RoleColorInput,
  SemanticColorRole,
  SolidMode,
  TintedNeutralScale,
  TokenTree
} from './types.ts'

const require = createRequire(import.meta.url)

const DEFAULT_ROLE_SCALE: Record<SemanticColorRole, BuiltinColorScale> = {
  primary: 'indigo',
  secondary: 'cyan',
  info: 'blue',
  success: 'green',
  warning: 'yellow',
  danger: 'red',
  neutral: 'gray'
}

const BUILTIN_SCALES = new Set<string>([
  'gray', 'coolGray', 'warmGray',
  'cyan', 'blue', 'indigo', 'purple', 'magenta',
  'red', 'orange', 'yellow', 'green', 'mint'
])

const CHROMATIC_STEPS: readonly ChromaticStepKey[] = [
  '100', '200', '300', '400', '500', '600',
  '700', '800', '900', '1000', '1100', '1200', '1300'
]

const NEUTRAL_STEPS: readonly NeutralStepKey[] = ['50', ...CHROMATIC_STEPS]

const SURFACE_LIGHTNESS: Record<NeutralStepKey, number> = {
  50: 0.984,
  100: 0.968,
  200: 0.93,
  300: 0.87,
  400: 0.79,
  500: 0.698,
  600: 0.6,
  700: 0.55,
  800: 0.468,
  900: 0.396,
  1000: 0.344,
  1100: 0.288,
  1200: 0.244,
  1300: 0.208
}

const SURFACE_CHROMA: Record<NeutralStepKey, number> = {
  50: 0.003,
  100: 0.005,
  200: 0.009,
  300: 0.013,
  400: 0.015,
  500: 0.017,
  600: 0.018,
  700: 0.018,
  800: 0.018,
  900: 0.017,
  1000: 0.015,
  1100: 0.013,
  1200: 0.011,
  1300: 0.009
}

export type TokenFileMap = Record<string, TokenTree>

export function resolveDefaultTokensDir(): string {
  return path.resolve(
    path.dirname(require.resolve('@pact-design/tokens/global/color.json')),
    '..'
  )
}

export function loadDefaultTokenFiles(tokensDir = resolveDefaultTokensDir()): TokenFileMap {
  const files: TokenFileMap = {}

  function walk(dir: string, relPrefix = ''): void {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name)
      const relPath = relPrefix ? `${relPrefix}/${entry.name}` : entry.name
      if (entry.isDirectory()) {
        walk(fullPath, relPath)
      } else if (entry.name.endsWith('.json')) {
        files[relPath] = JSON.parse(fs.readFileSync(fullPath, 'utf-8')) as TokenTree
      }
    }
  }

  walk(tokensDir)
  return files
}

function makeColorToken(colorStr: string): TokenTree {
  const [L, C, H] = colorValueToOklch(colorStr)
  let clampedC = C
  while (clampedC > 0 && !oklchToRgb(L, clampedC, H).inGamut) {
    clampedC = Math.round((clampedC - 0.001) * 10000) / 10000
  }
  const hex = oklchToHex(L, clampedC, H) ?? '#000000'
  return {
    $value: {
      colorSpace: 'oklch',
      components: [L, clampedC, H],
      alpha: 1,
      hex
    },
    $type: 'color'
  }
}

function makeOklchToken(L: number, C: number, H: number): TokenTree {
  let clampedC = Math.max(0, C)
  while (clampedC > 0 && !oklchToRgb(L, clampedC, H).inGamut) {
    clampedC = Math.round((clampedC - 0.001) * 10000) / 10000
  }
  const hex = oklchToHex(L, clampedC, H) ?? '#000000'
  return {
    $value: {
      colorSpace: 'oklch',
      components: [L, clampedC, H],
      alpha: 1,
      hex
    },
    $type: 'color'
  }
}

function makeColorAlias(ref: string): TokenTree {
  return { $value: ref, $type: 'color' }
}

function isTintedNeutral(input: RoleColorInput): input is TintedNeutralScale {
  return typeof input === 'object' && input !== null && 'tintHue' in input
}

function isCustomNeutral(input: RoleColorInput): input is CustomNeutralScale {
  return typeof input === 'object' && input !== null && 'steps' in input && '50' in input.steps
}

function isCustomChromatic(input: RoleColorInput): input is CustomChromaticScale {
  return typeof input === 'object' && input !== null && 'steps' in input && !('50' in input.steps)
}

function getScaleNode(files: TokenFileMap, scaleKey: string): Record<string, { $value: { components: [number, number, number]; hex: string } }> {
  const globalColor = (files['global/color.json']?.pd as TokenTree)?.global as TokenTree
  const colorGroup = globalColor?.color as TokenTree
  const scale = colorGroup?.[scaleKey]
  if (!scale || typeof scale !== 'object') {
    throw new Error(`Unknown global color scale "${scaleKey}"`)
  }
  return scale as Record<string, { $value: { components: [number, number, number]; hex: string } }>
}

function shouldUseBrightSolid(
  scaleKey: string,
  solidMode: SolidMode,
  files: TokenFileMap
): boolean {
  if (solidMode === 'bright') return true
  if (solidMode === 'standard') return false
  if (scaleKey === 'yellow') return true

  const scale = getScaleNode(files, scaleKey)
  const step400 = scale['400']?.$value
  const step500 = scale['500']?.$value
  const step600 = scale['600']?.$value
  if (!step400 || !step500 || !step600) return false

  const darkInk = getScaleNode(files, 'gray')['1300'].$value.hex
  const brightEnough =
    step400.components[0] >= 0.8 &&
    step500.components[0] >= 0.78 &&
    step600.components[0] >= 0.74
  if (!brightEnough) return false

  return [step400.hex, step500.hex, step600.hex].every((bg) => {
    const res = evaluateContrast(darkInk, bg, 4.5, 60)
    return res.passesTarget && res.passesWcag
  })
}

function replaceGlobalScaleInSubtree(node: unknown, fromScale: string, toScale: string): void {
  if (!node || typeof node !== 'object') return
  const record = node as TokenTree
  for (const [key, val] of Object.entries(record)) {
    if (key === '$value' && typeof val === 'string') {
      record[key] = val.replace(
        new RegExp(`\\{pd\\.global\\.color\\.${fromScale}\\.(\\d+)\\}`, 'g'),
        `{pd.global.color.${toScale}.$1}`
      )
    } else if (val && typeof val === 'object') {
      replaceGlobalScaleInSubtree(val, fromScale, toScale)
    }
  }
}

function getSystemColorRoot(file: TokenTree): TokenTree {
  return ((file.pd as TokenTree).system as TokenTree).color as TokenTree
}

function applyNeutralRole(files: TokenFileMap, input: RoleColorInput): void {
  const globalColor = ((files['global/color.json'].pd as TokenTree).global as TokenTree).color as TokenTree
  let targetScale: string
  let surface0Ref = '{pd.global.color.white}'
  let customContrastRef: string | undefined

  if (typeof input === 'string') {
    if (!BUILTIN_SCALES.has(input)) {
      throw new Error(`Unknown built-in color scale "${input}" for role "neutral"`)
    }
    if (input !== 'gray' && input !== 'coolGray' && input !== 'warmGray') {
      throw new Error(`Role "neutral" requires a neutral scale (gray, coolGray, warmGray), tinted neutral, or custom neutral scale; received "${input}"`)
    }
    targetScale = input
    if (input === 'coolGray') {
      globalColor['custom-neutral-0'] = makeOklchToken(0.996, 0.001, 242)
      surface0Ref = '{pd.global.color.custom-neutral-0}'
    } else if (input === 'warmGray') {
      globalColor['custom-neutral-0'] = makeOklchToken(0.996, 0.0015, 104.8)
      surface0Ref = '{pd.global.color.custom-neutral-0}'
    }
  } else if (isTintedNeutral(input)) {
    const hue = input.tintHue
    const mult = input.chromaScale ?? 1
    const scaleObj: TokenTree = {}
    for (const step of NEUTRAL_STEPS) {
      scaleObj[step] = makeOklchToken(SURFACE_LIGHTNESS[step], SURFACE_CHROMA[step] * mult, hue)
    }
    targetScale = 'custom-neutral'
    globalColor[targetScale] = scaleObj
    globalColor['custom-neutral-0'] = makeOklchToken(0.996, 0.0015 * mult, hue)
    surface0Ref = '{pd.global.color.custom-neutral-0}'
  } else if (isCustomNeutral(input)) {
    const scaleObj: TokenTree = {}
    for (const step of NEUTRAL_STEPS) {
      scaleObj[step] = makeColorToken(input.steps[step])
    }
    targetScale = 'custom-neutral'
    globalColor[targetScale] = scaleObj
    if (input.surface0) {
      globalColor['custom-neutral-0'] = makeColorToken(input.surface0)
      surface0Ref = '{pd.global.color.custom-neutral-0}'
    }
    if (input.contrast) {
      globalColor['custom-neutral-contrast'] = makeColorToken(input.contrast)
      customContrastRef = '{pd.global.color.custom-neutral-contrast}'
    }
  } else {
    throw new Error('Role "neutral" requires a neutral scale, TintedNeutralScale, or CustomNeutralScale (including step "50")')
  }

  const sysColor = getSystemColorRoot(files['system/color.json'])
  const lightColor = getSystemColorRoot(files['system/color.light.json'])
  const darkColor = getSystemColorRoot(files['system/color.dark.json'])

  // Rewrite neutral bg/fg/border references from gray -> targetScale
  const neutralBgGroups = ['base', 'layer-1', 'layer-2', 'floating', 'field', 'track', 'neutral']
  for (const group of neutralBgGroups) {
    replaceGlobalScaleInSubtree((sysColor.bg as TokenTree)[group], 'gray', targetScale)
    replaceGlobalScaleInSubtree((lightColor.bg as TokenTree)[group], 'gray', targetScale)
    replaceGlobalScaleInSubtree((darkColor.bg as TokenTree)[group], 'gray', targetScale)
  }

  // Light floating & field surfaces reference surface0Ref
  if (surface0Ref !== '{pd.global.color.white}') {
    const lightBg = lightColor.bg as TokenTree
    ;(lightBg.floating as TokenTree).$root = makeColorAlias(surface0Ref)
    ;(lightBg.field as TokenTree).$root = makeColorAlias(surface0Ref)
  }

  for (const key of ['$root', 'muted', 'subtle', 'disabled', 'neutral']) {
    replaceGlobalScaleInSubtree((lightColor.fg as TokenTree)[key], 'gray', targetScale)
    replaceGlobalScaleInSubtree((darkColor.fg as TokenTree)[key], 'gray', targetScale)
  }
  if (customContrastRef) {
    ;((lightColor.fg as TokenTree).neutral as TokenTree)['on-solid'] = makeColorAlias(customContrastRef)
    ;((darkColor.fg as TokenTree).neutral as TokenTree)['on-solid'] = makeColorAlias(customContrastRef)
  }

  for (const key of ['$root', 'subtle', 'field', 'strong', 'disabled', 'neutral']) {
    replaceGlobalScaleInSubtree((lightColor.border as TokenTree)[key], 'gray', targetScale)
    replaceGlobalScaleInSubtree((darkColor.border as TokenTree)[key], 'gray', targetScale)
  }
}

function applyChromaticRole(
  files: TokenFileMap,
  role: Exclude<SemanticColorRole, 'neutral'>,
  input: RoleColorInput
): void {
  const globalColor = ((files['global/color.json'].pd as TokenTree).global as TokenTree).color as TokenTree
  const defaultScale = DEFAULT_ROLE_SCALE[role]
  let targetScale: string
  let solidMode: SolidMode = 'auto'
  let customContrastRef: string | undefined

  if (typeof input === 'string') {
    if (!BUILTIN_SCALES.has(input)) {
      throw new Error(`Unknown built-in color scale "${input}" for role "${role}"`)
    }
    targetScale = input
  } else if (isCustomChromatic(input)) {
    const scaleKey = `custom-${toKebabCase(role)}`
    const scaleObj: TokenTree = {}
    for (const step of CHROMATIC_STEPS) {
      scaleObj[step] = makeColorToken(input.steps[step])
    }
    globalColor[scaleKey] = scaleObj
    targetScale = scaleKey
    solidMode = input.solidMode ?? 'auto'
    if (input.contrast) {
      const contrastKey = `${scaleKey}-contrast`
      globalColor[contrastKey] = makeColorToken(input.contrast)
      customContrastRef = `{pd.global.color.${contrastKey}}`
    }
  } else {
    throw new Error(`Role "${role}" requires a built-in scale name or CustomChromaticScale`)
  }

  const sysColor = getSystemColorRoot(files['system/color.json'])
  const lightColor = getSystemColorRoot(files['system/color.light.json'])
  const darkColor = getSystemColorRoot(files['system/color.dark.json'])

  // Rewrite subtle, fg, and border references from defaultScale -> targetScale
  for (const root of [sysColor, lightColor, darkColor]) {
    replaceGlobalScaleInSubtree((root.bg as TokenTree)?.[role], defaultScale, targetScale)
    replaceGlobalScaleInSubtree((root.fg as TokenTree)?.[role], defaultScale, targetScale)
    replaceGlobalScaleInSubtree((root.border as TokenTree)?.[role], defaultScale, targetScale)
  }

  // Configure solid states + on-solid ink according to solidMode
  const bright = shouldUseBrightSolid(targetScale, solidMode, files)
  const sysSolid = ((sysColor.bg as TokenTree)[role] as TokenTree).solid as TokenTree
  const lightSolid = ((lightColor.bg as TokenTree)[role] as TokenTree).solid as TokenTree
  const darkSolid = ((darkColor.bg as TokenTree)[role] as TokenTree).solid as TokenTree
  const onSolidContainer = (sysColor.fg as TokenTree)[role] as TokenTree

  // Clear existing solid keys before writing canonical mapping so light/dark stay symmetric
  for (const obj of [sysSolid, lightSolid, darkSolid]) {
    for (const key of Object.keys(obj)) delete obj[key]
  }

  if (bright) {
    lightSolid.$root = makeColorAlias(`{pd.global.color.${targetScale}.400}`)
    lightSolid.hover = makeColorAlias(`{pd.global.color.${targetScale}.500}`)
    darkSolid.$root = makeColorAlias(`{pd.global.color.${targetScale}.400}`)
    darkSolid.hover = makeColorAlias(`{pd.global.color.${targetScale}.500}`)
    sysSolid.active = makeColorAlias(`{pd.global.color.${targetScale}.600}`)
    onSolidContainer['on-solid'] = makeColorAlias(customContrastRef ?? '{pd.global.color.gray.1300}')
  } else if (role === 'secondary' && targetScale === 'cyan') {
    sysSolid.$root = makeColorAlias(`{pd.global.color.${targetScale}.800}`)
    lightSolid.hover = makeColorAlias(`{pd.global.color.${targetScale}.900}`)
    lightSolid.active = makeColorAlias(`{pd.global.color.${targetScale}.1000}`)
    darkSolid.hover = makeColorAlias(`{pd.global.color.${targetScale}.700}`)
    darkSolid.active = makeColorAlias(`{pd.global.color.${targetScale}.900}`)
    onSolidContainer['on-solid'] = makeColorAlias(customContrastRef ?? '{pd.global.color.white}')
  } else {
    lightSolid.$root = makeColorAlias(`{pd.global.color.${targetScale}.700}`)
    lightSolid.hover = makeColorAlias(`{pd.global.color.${targetScale}.800}`)
    darkSolid.$root = makeColorAlias(`{pd.global.color.${targetScale}.800}`)
    darkSolid.hover = makeColorAlias(`{pd.global.color.${targetScale}.700}`)
    sysSolid.active = makeColorAlias(`{pd.global.color.${targetScale}.900}`)
    onSolidContainer['on-solid'] = makeColorAlias(customContrastRef ?? '{pd.global.color.white}')
  }
}

export interface ResolvedThemeTokens {
  files: TokenFileMap
  audit: ColorAuditResult
}

export function resolveThemeTokens(
  config: PactThemeConfig,
  tokensDir = resolveDefaultTokensDir()
): ResolvedThemeTokens {
  const files = loadDefaultTokenFiles(tokensDir)

  if (config.colors) {
    // Apply neutral first so dark ink (`gray.1300`) and surface references are ready.
    if (config.colors.neutral !== undefined) {
      applyNeutralRole(files, config.colors.neutral)
    }

    const chromaticRoles: Array<Exclude<SemanticColorRole, 'neutral'>> = [
      'primary', 'secondary', 'info', 'success', 'warning', 'danger'
    ]
    for (const role of chromaticRoles) {
      const input = config.colors[role]
      if (input !== undefined) {
        applyChromaticRole(files, role, input)
      }
    }
  }

  if (config.overrides) {
    if (config.overrides.global) {
      files['global/_theme-overrides.json'] = {
        pd: { global: structuredClone(config.overrides.global) }
      }
    }
    if (config.overrides.system) {
      files['system/_theme-overrides.json'] = {
        pd: { system: structuredClone(config.overrides.system) }
      }
    }
    if (config.overrides.light) {
      files['system/_theme-overrides.light.json'] = {
        pd: { system: structuredClone(config.overrides.light) }
      }
    }
    if (config.overrides.dark) {
      files['system/_theme-overrides.dark.json'] = {
        pd: { system: structuredClone(config.overrides.dark) }
      }
    }
    if (config.overrides.component) {
      files['component/_theme-overrides.json'] = {
        pd: { component: structuredClone(config.overrides.component) }
      }
    }
  }

  const auditMode = config.audit ?? 'error'
  const audit: ColorAuditResult =
    auditMode === 'off'
      ? { ok: true, issues: [] }
      : auditColorTokens(files, { includeGlobalMidpoint: false })

  if (auditMode === 'error' && !audit.ok) {
    const label = config.name ? `Theme "${config.name}"` : 'Custom theme'
    const summary = audit.issues.map((issue) => `  - [${issue.rule}] ${issue.message}`).join('\n')
    throw new Error(`${label} failed contrast/hue audit (${audit.issues.length} issue(s)):\n${summary}`)
  }

  return { files, audit }
}
