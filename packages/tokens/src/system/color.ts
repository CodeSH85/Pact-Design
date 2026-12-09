import {
  createThemedToken,
  createTokenRef,
  type DtcgToken,
  type ThemedToken
} from '../builders/index.ts'
import type { GlobalColorKey, GlobalRefPath } from '../global/index.ts'

const ROLE_STOPS = ['100', '200', '300', '400', '500', '600', '700', '800', '900', '1000'] as const
const SURFACE_STOPS = [
  '50', '100', '200', '300', '400', '500', '600',
  '700', '800', '900', '1000', '1100', '1200'
] as const

type Stop = (typeof ROLE_STOPS)[number]
type SurfaceStop = '0' | (typeof SURFACE_STOPS)[number]
type ThemePaletteRole = 'primary' | 'secondary'
type PaletteRoleRef = `pd.system.color.palette.${ThemePaletteRole}.${Stop}`
type PaletteSurfaceRef = `pd.system.color.palette.surface.${SurfaceStop}`

type SystemSelfColorRef =
  | 'pd.system.color.surface.layer-2.$root'
  | 'pd.system.color.primary.border.strong'
  | 'pd.system.color.danger.border.strong'
  | PaletteRoleRef
  | PaletteSurfaceRef

export type SystemColorRef = GlobalColorKey | GlobalRefPath<'color'> | SystemSelfColorRef
type ResolvedColorRef = GlobalRefPath<'color'> | SystemSelfColorRef
export type SystemColorInput = SystemColorRef | DtcgToken<'color', string>

function resolveColorRef(path: SystemColorRef): ResolvedColorRef {
  return (path.startsWith('pd.') ? path : `pd.global.color.${path}`) as ResolvedColorRef
}

function toColorToken(input: SystemColorInput): DtcgToken<'color', string> {
  return typeof input === 'string' ? createTokenRef('color', resolveColorRef(input)) : input
}

export function createThemedColor({ light, dark }: { light: SystemColorInput, dark: SystemColorInput }):
  | DtcgToken<'color', string>
  | ThemedToken<DtcgToken<'color', string>> {
  const lightToken = toColorToken(light)
  const darkToken = toColorToken(dark)
  if (lightToken.$value === darkToken.$value) {
    return lightToken
  }
  return createThemedToken(lightToken, darkToken)
}

type HuePalette = 'indigo' | 'blue' | 'green' | 'red' | 'orange' | 'coolGray'
type SemanticSource = HuePalette | `pd.system.color.palette.${ThemePaletteRole}`

function buildRolePaletteAliases(hue: HuePalette): Record<Stop, DtcgToken<'color', `{${GlobalRefPath<'color'>}}`>> {
  return Object.fromEntries(
    ROLE_STOPS.map((stop) => [stop, createTokenRef('color', `pd.global.color.${hue}.${stop}` as GlobalRefPath<'color'>)])
  ) as Record<Stop, DtcgToken<'color', `{${GlobalRefPath<'color'>}}`>>
}

function buildSurfacePaletteAliases(): Record<SurfaceStop, DtcgToken<'color', `{${GlobalRefPath<'color'>}}`>> {
  return Object.fromEntries([
    ['0', createTokenRef('color', 'pd.global.color.white' as GlobalRefPath<'color'>)],
    ...SURFACE_STOPS.map((stop) => [stop, createTokenRef('color', `pd.global.color.gray.${stop}` as GlobalRefPath<'color'>)])
  ]) as Record<SurfaceStop, DtcgToken<'color', `{${GlobalRefPath<'color'>}}`>>
}

function resolveSurfaceStop(stop: SurfaceStop): PaletteSurfaceRef {
  return `pd.system.color.palette.surface.${stop}`
}

function resolveStopRef(source: SemanticSource, stop: Stop): SystemColorRef {
  return `${source}.${stop}` as SystemColorRef
}

function buildSemanticScale(
  source: SemanticSource,
  solidLight: readonly [Stop, Stop, Stop] = ['600', '700', '800']
) {
  const [lRoot, lStrong, lStronger] = solidLight
  return {
    $root: createThemedColor({ light: resolveStopRef(source, lRoot), dark: resolveStopRef(source, '700') }),
    vivid: toColorToken(resolveStopRef(source, '600')),
    strong: createThemedColor({ light: resolveStopRef(source, lStrong), dark: resolveStopRef(source, '600') }),
    stronger: createThemedColor({ light: resolveStopRef(source, lStronger), dark: resolveStopRef(source, '800') }),
    subtle: createThemedColor({ light: resolveStopRef(source, '100'), dark: resolveStopRef(source, '1000') }),
    muted: createThemedColor({ light: resolveStopRef(source, '200'), dark: resolveStopRef(source, '900') }),
    soft: createThemedColor({ light: resolveStopRef(source, '300'), dark: resolveStopRef(source, '800') }),
    text: {
      $root: createThemedColor({ light: resolveStopRef(source, '700'), dark: resolveStopRef(source, '400') }),
      strong: createThemedColor({ light: resolveStopRef(source, '800'), dark: resolveStopRef(source, '300') }),
      stronger: createThemedColor({ light: resolveStopRef(source, '900'), dark: resolveStopRef(source, '200') })
    },
    border: {
      $root: createThemedColor({ light: resolveStopRef(source, '300'), dark: resolveStopRef(source, '800') }),
      strong: createThemedColor({ light: resolveStopRef(source, '600'), dark: resolveStopRef(source, '400') })
    }
  } as const
}

function buildOnSemanticScale(source: SemanticSource) {
  return {
    $root: toColorToken('white'),
    subtle: createThemedColor({ light: resolveStopRef(source, '800'), dark: resolveStopRef(source, '300') })
  } as const
}

export const systemColor = {
  palette: {
    primary: buildRolePaletteAliases('indigo'),
    secondary: buildRolePaletteAliases('blue'),
    surface: buildSurfacePaletteAliases()
  },
  surface: {
    base: createThemedColor({ light: resolveSurfaceStop('0'), dark: resolveSurfaceStop('1200') }),
    'layer-1': {
      $root: createThemedColor({ light: resolveSurfaceStop('50'), dark: resolveSurfaceStop('1100') }),
      hover: createThemedColor({ light: resolveSurfaceStop('100'), dark: resolveSurfaceStop('1000') }),
      active: createThemedColor({ light: resolveSurfaceStop('200'), dark: resolveSurfaceStop('900') }),
      selected: {
        $root: createThemedColor({ light: resolveSurfaceStop('200'), dark: resolveSurfaceStop('900') }),
        hover: createThemedColor({ light: resolveSurfaceStop('300'), dark: resolveSurfaceStop('800') })
      }
    },
    'layer-2': {
      $root: createThemedColor({ light: resolveSurfaceStop('100'), dark: resolveSurfaceStop('1000') }),
      hover: createThemedColor({ light: resolveSurfaceStop('200'), dark: resolveSurfaceStop('900') }),
      active: createThemedColor({ light: resolveSurfaceStop('300'), dark: resolveSurfaceStop('800') }),
      selected: {
        $root: createThemedColor({ light: resolveSurfaceStop('200'), dark: resolveSurfaceStop('900') }),
        hover: createThemedColor({ light: resolveSurfaceStop('300'), dark: resolveSurfaceStop('800') })
      }
    },
    elevated: createThemedColor({
      light: resolveSurfaceStop('0'),
      dark: 'pd.system.color.surface.layer-2.$root'
    }),
    backdrop: createThemedColor({ light: 'scrim.01', dark: 'scrim.02' }),
    hover: createThemedColor({ light: resolveSurfaceStop('100'), dark: resolveSurfaceStop('1000') }),
    active: createThemedColor({ light: resolveSurfaceStop('200'), dark: resolveSurfaceStop('900') }),
    selected: {
      $root: createThemedColor({ light: resolveSurfaceStop('200'), dark: resolveSurfaceStop('900') }),
      hover: createThemedColor({ light: resolveSurfaceStop('300'), dark: resolveSurfaceStop('800') })
    },
    control: {
      $root: createThemedColor({ light: resolveSurfaceStop('300'), dark: resolveSurfaceStop('800') }),
      hover: createThemedColor({ light: resolveSurfaceStop('400'), dark: resolveSurfaceStop('700') })
    },
    disabled: createThemedColor({ light: resolveSurfaceStop('200'), dark: resolveSurfaceStop('1000') })
  },
  fg: {
    $root: createThemedColor({ light: resolveSurfaceStop('1100'), dark: resolveSurfaceStop('200') }),
    muted: createThemedColor({ light: resolveSurfaceStop('900'), dark: resolveSurfaceStop('300') }),
    subtle: createThemedColor({ light: resolveSurfaceStop('700'), dark: resolveSurfaceStop('400') }),
    disabled: createThemedColor({ light: resolveSurfaceStop('500'), dark: resolveSurfaceStop('600') })
  },
  border: {
    $root: createThemedColor({ light: resolveSurfaceStop('300'), dark: resolveSurfaceStop('800') }),
    subtle: createThemedColor({ light: resolveSurfaceStop('200'), dark: resolveSurfaceStop('900') }),
    strong: createThemedColor({ light: resolveSurfaceStop('600'), dark: resolveSurfaceStop('400') }),
    focus: {
      $root: toColorToken('pd.system.color.primary.border.strong'),
      danger: toColorToken('pd.system.color.danger.border.strong'),
      halo: createTokenRef('color', 'pd.system.color.border.focus.$root', {
        'org.pact.alpha': '{pd.system.opacity.halo}'
      }),
      'danger-halo': createTokenRef('color', 'pd.system.color.border.focus.danger', {
        'org.pact.alpha': '{pd.system.opacity.halo}'
      })
    }
  },
  primary: buildSemanticScale('pd.system.color.palette.primary'),
  'on-primary': buildOnSemanticScale('pd.system.color.palette.primary'),
  secondary: buildSemanticScale('pd.system.color.palette.secondary', ['700', '800', '900']),
  'on-secondary': buildOnSemanticScale('pd.system.color.palette.secondary'),
  success: buildSemanticScale('green'),
  'on-success': buildOnSemanticScale('green'),
  danger: buildSemanticScale('red'),
  'on-danger': buildOnSemanticScale('red'),
  warning: buildSemanticScale('orange'),
  'on-warning': buildOnSemanticScale('orange'),
  info: buildSemanticScale('blue'),
  'on-info': buildOnSemanticScale('blue'),
  neutral: buildSemanticScale('coolGray', ['700', '800', '900']),
  'on-neutral': buildOnSemanticScale('coolGray'),
  shadow: {
    xs: createThemedColor({ light: 'shadow.01', dark: 'shadow.06' }),
    sm: createThemedColor({ light: 'shadow.02', dark: 'shadow.07' }),
    md: createThemedColor({ light: 'shadow.03', dark: 'shadow.08' }),
    lg: createThemedColor({ light: 'shadow.04', dark: 'shadow.09' }),
    xl: createThemedColor({ light: 'shadow.05', dark: 'shadow.10' })
  }
} as const
