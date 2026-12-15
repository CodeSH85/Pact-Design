import { toKebabCase } from '@pact-design/tokens/utils/helper.js'

export type RolePaletteId =
  | 'indigo'
  | 'blue'
  | 'cyan'
  | 'mint'
  | 'green'
  | 'lime'
  | 'amber'
  | 'orange'
  | 'red'
  | 'magenta'
  | 'purple'
  | 'coolGray'

export type SurfacePresetId =
  | 'gray'
  | 'coolGray'
  | 'warmGray'
  | 'blue'
  | 'indigo'
  | 'sage'
  | 'purple'
  | 'rose'

export interface SiteThemeSelection {
  primary: RolePaletteId
  secondary: RolePaletteId
  surface: SurfacePresetId
}

export const DEFAULT_SITE_THEME: SiteThemeSelection = {
  primary: 'indigo',
  secondary: 'cyan',
  surface: 'gray'
}

export interface SolidOverride {
  root: string
  hover: string
  active: string
  contrast: string
}

export interface RolePresetOption {
  id: RolePaletteId
  label: string
  cssSlug: string
  swatchColor: string
  contrastColor?: string
  solidOverride?: SolidOverride
}

export interface SurfacePresetOption {
  id: SurfacePresetId
  label: string
  swatchColor: string
  /** Resolved CSS value per surface stop (`0`, `50`, `100`..`1200`). */
  stops: Record<SurfaceStopKey, string>
}

const ROLE_STOP_KEYS = [
  '100', '200', '300', '400', '500', '600', '700', '800', '900', '1000'
] as const

const SURFACE_STOP_KEYS = [
  '0', '50', '100', '200', '300', '400', '500', '550', '600',
  '700', '800', '900', '1000', '1100', '1200'
] as const

type SurfaceStopKey = (typeof SURFACE_STOP_KEYS)[number]

/** Exact lightness ramp matching `globalColor.gray` so tinted surfaces preserve contrast. */
const SURFACE_LIGHTNESS: Record<Exclude<SurfaceStopKey, '0'>, number> = {
  50: 0.984,
  100: 0.968,
  200: 0.93,
  300: 0.87,
  400: 0.79,
  500: 0.698,
  550: 0.6,
  600: 0.55,
  700: 0.468,
  800: 0.396,
  900: 0.344,
  1000: 0.288,
  1100: 0.244,
  1200: 0.208
}

const SURFACE_CHROMA: Record<Exclude<SurfaceStopKey, '0'>, number> = {
  50: 0.003,
  100: 0.005,
  200: 0.009,
  300: 0.013,
  400: 0.015,
  500: 0.017,
  550: 0.018,
  600: 0.018,
  700: 0.018,
  800: 0.017,
  900: 0.015,
  1000: 0.013,
  1100: 0.011,
  1200: 0.009
}

function buildGlobalSurfaceStops(
  paletteKey: 'gray' | 'coolGray' | 'warmGray',
  stop0: string
): Record<SurfaceStopKey, string> {
  const slug = toKebabCase(paletteKey)
  const stops = { 0: stop0 } as Record<SurfaceStopKey, string>
  for (const key of SURFACE_STOP_KEYS) {
    if (key === '0') continue
    stops[key] = `var(--pd-global-color-${slug}-${key})`
  }
  return stops
}

function buildTintedSurfaceStops(hue: number): Record<SurfaceStopKey, string> {
  const stops = {
    0: `oklch(0.996 0.0015 ${hue})`
  } as Record<SurfaceStopKey, string>

  for (const key of SURFACE_STOP_KEYS) {
    if (key === '0') continue
    stops[key] = `oklch(${SURFACE_LIGHTNESS[key]} ${SURFACE_CHROMA[key]} ${hue})`
  }
  return stops
}

interface RolePresetSpec {
  id: RolePaletteId
  label: string
  globalScale?: string
  swatchColor?: string
  solidOverride?: SolidOverride
}

const BRIGHT_CONTRAST_INK = 'var(--pd-global-color-gray-1200)'

const ROLE_META: ReadonlyArray<RolePresetSpec> = [
  { id: 'indigo', label: 'Indigo' },
  { id: 'blue', label: 'Blue' },
  { id: 'cyan', label: 'Cyan' },
  { id: 'mint', label: 'Mint' },
  { id: 'green', label: 'Green' },
  {
    id: 'lime',
    label: 'Lime',
    globalScale: 'green',
    swatchColor: 'oklch(0.86 0.19 128)',
    solidOverride: {
      root: 'oklch(0.86 0.19 128)',
      hover: 'oklch(0.82 0.19 128)',
      active: 'oklch(0.77 0.18 128)',
      contrast: BRIGHT_CONTRAST_INK
    }
  },
  {
    id: 'amber',
    label: 'Amber',
    globalScale: 'yellow',
    swatchColor: 'oklch(0.86 0.17 88)',
    solidOverride: {
      root: 'oklch(0.86 0.17 88)',
      hover: 'oklch(0.82 0.17 86)',
      active: 'oklch(0.78 0.165 84)',
      contrast: BRIGHT_CONTRAST_INK
    }
  },
  { id: 'orange', label: 'Orange' },
  { id: 'red', label: 'Red' },
  { id: 'magenta', label: 'Magenta' },
  { id: 'purple', label: 'Purple' },
  { id: 'coolGray', label: 'Slate' }
]

export const ROLE_PRESETS: ReadonlyArray<RolePresetOption> = ROLE_META.map(
  ({ id, label, globalScale, swatchColor, solidOverride }) => {
    const cssSlug = toKebabCase(globalScale ?? id)
    return {
      id,
      label,
      cssSlug,
      swatchColor: swatchColor ?? `var(--pd-global-color-${cssSlug}-500)`,
      contrastColor: solidOverride?.contrast,
      solidOverride
    }
  }
)

export const SURFACE_PRESETS: ReadonlyArray<SurfacePresetOption> = [
  {
    id: 'gray',
    label: 'Neutral',
    swatchColor: 'var(--pd-global-color-gray-500)',
    stops: buildGlobalSurfaceStops('gray', 'var(--pd-global-color-white)')
  },
  {
    id: 'coolGray',
    label: 'Slate',
    swatchColor: 'oklch(0.62 0.015 242)',
    stops: buildGlobalSurfaceStops('coolGray', 'oklch(0.996 0.001 242)')
  },
  {
    id: 'warmGray',
    label: 'Stone',
    swatchColor: 'oklch(0.62 0.018 104.8)',
    stops: buildGlobalSurfaceStops('warmGray', 'oklch(0.996 0.0015 104.8)')
  },
  {
    id: 'blue',
    label: 'Ocean',
    swatchColor: 'oklch(0.58 0.038 250)',
    stops: buildTintedSurfaceStops(250)
  },
  {
    id: 'indigo',
    label: 'Indigo',
    swatchColor: 'oklch(0.58 0.038 275)',
    stops: buildTintedSurfaceStops(275)
  },
  {
    id: 'sage',
    label: 'Sage',
    swatchColor: 'oklch(0.58 0.034 155)',
    stops: buildTintedSurfaceStops(155)
  },
  {
    id: 'purple',
    label: 'Amethyst',
    swatchColor: 'oklch(0.58 0.036 295)',
    stops: buildTintedSurfaceStops(295)
  },
  {
    id: 'rose',
    label: 'Rose',
    swatchColor: 'oklch(0.58 0.034 15)',
    stops: buildTintedSurfaceStops(15)
  }
]

export const EXPOSED_THEME_VARS: ReadonlyArray<{
  cssVar: string
  label: string
}> = [
  { cssVar: '--pd-system-color-bg-primary-solid', label: 'bg.primary.solid' },
  { cssVar: '--pd-system-color-fg-primary-on-solid', label: 'fg.primary.on-solid' },
  { cssVar: '--pd-system-color-bg-secondary-solid', label: 'bg.secondary.solid' },
  { cssVar: '--pd-system-color-bg-base', label: 'bg.base' },
  { cssVar: '--pd-system-color-bg-layer-1', label: 'bg.layer-1' },
  { cssVar: '--pd-system-color-bg-layer-2', label: 'bg.layer-2' }
]

const STYLE_ELEMENT_ID = 'pact-site-theme'

export function isDefaultSiteTheme(theme: SiteThemeSelection): boolean {
  return (
    theme.primary === DEFAULT_SITE_THEME.primary &&
    theme.secondary === DEFAULT_SITE_THEME.secondary &&
    theme.surface === DEFAULT_SITE_THEME.surface
  )
}

function buildRoleOverrideLines(
  role: 'primary' | 'secondary',
  paletteId: RolePaletteId
): { rootLines: string[], themeLines: string[] } {
  const preset = ROLE_PRESETS.find((p) => p.id === paletteId)
  const slug = preset?.cssSlug ?? toKebabCase(paletteId)
  const rootLines = ROLE_STOP_KEYS.map(
    (stop) => `  --pd-system-color-palette-${role}-${stop}: var(--pd-global-color-${slug}-${stop});`
  )
  const themeLines: string[] = []

  if (preset?.solidOverride) {
    const { root, hover, active, contrast } = preset.solidOverride
    rootLines.push(`  --pd-system-color-palette-${role}-contrast: ${contrast};`)
    themeLines.push(
      `  --pd-system-color-bg-${role}-solid: ${root};`,
      `  --pd-system-color-bg-${role}-solid-hover: ${hover};`,
      `  --pd-system-color-bg-${role}-solid-active: ${active};`
    )
  }

  return { rootLines, themeLines }
}

/**
 * Generates CSS overriding `:root` palette aliases when the selection differs from Pact Design's defaults.
 * Focus halos derive dynamically via `color-mix()` so no theme-specific halo overrides are needed.
 */
export function buildSiteThemeCss(theme: SiteThemeSelection): string {
  if (isDefaultSiteTheme(theme)) return ''

  const rootLines: string[] = []
  const themeLines: string[] = []

  if (theme.primary !== DEFAULT_SITE_THEME.primary) {
    const primary = buildRoleOverrideLines('primary', theme.primary)
    rootLines.push(...primary.rootLines)
    themeLines.push(...primary.themeLines)
  }

  if (theme.secondary !== DEFAULT_SITE_THEME.secondary) {
    const secondary = buildRoleOverrideLines('secondary', theme.secondary)
    rootLines.push(...secondary.rootLines)
    themeLines.push(...secondary.themeLines)
  }

  if (theme.surface !== DEFAULT_SITE_THEME.surface) {
    const preset = SURFACE_PRESETS.find((p) => p.id === theme.surface)
    if (preset) {
      for (const stop of SURFACE_STOP_KEYS) {
        rootLines.push(`  --pd-system-color-palette-neutral-${stop}: ${preset.stops[stop]};`)
      }
    }
  }

  const blocks: string[] = []
  if (rootLines.length > 0) {
    blocks.push(`:root {\n${rootLines.join('\n')}\n}`)
  }
  if (themeLines.length > 0) {
    blocks.push(
      `:root, [data-theme="light"], [data-theme="dark"], [data-theme="system"] {\n${themeLines.join('\n')}\n}`
    )
  }

  return blocks.join('\n\n')
}

export function applySiteTheme(theme: SiteThemeSelection): void {
  if (typeof document === 'undefined') return
  const css = buildSiteThemeCss(theme)
  const existing = document.getElementById(STYLE_ELEMENT_ID)

  if (!css) {
    existing?.remove()
    return
  }

  const styleEl = existing ?? document.createElement('style')
  styleEl.id = STYLE_ELEMENT_ID
  styleEl.textContent = css
  if (!existing) {
    document.head.appendChild(styleEl)
  }
}
