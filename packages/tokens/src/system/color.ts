import {
  createThemedToken,
  createTokenRef,
  type DtcgToken,
  type ThemedToken
} from '../builders/index.ts'
import type { GlobalColorKey, GlobalRefPath } from '../global/index.ts'

const ROLE_STOPS = ['100', '200', '300', '400', '500', '600', '700', '800', '900', '1000'] as const
const NEUTRAL_STOPS = [
  '50', '100', '200', '300', '400', '500', '600',
  '700', '800', '900', '1000', '1100', '1200'
] as const

type Stop = (typeof ROLE_STOPS)[number]
type NeutralStop = '0' | (typeof NEUTRAL_STOPS)[number]
type ThemePaletteRole = 'primary' | 'secondary'
type PaletteRoleRef = `pd.system.color.palette.${ThemePaletteRole}.${Stop}`
type PaletteNeutralRef = `pd.system.color.palette.neutral.${NeutralStop}`

type SystemSelfColorRef =
  | 'pd.system.color.border.primary.strong'
  | 'pd.system.color.border.danger.strong'
  | 'pd.system.color.border.focus.$root'
  | 'pd.system.color.border.focus.danger'
  | PaletteRoleRef
  | PaletteNeutralRef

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

type HuePalette = 'indigo' | 'blue' | 'green' | 'red' | 'orange'
type SemanticSource = HuePalette | `pd.system.color.palette.${ThemePaletteRole | 'neutral'}`

function buildRolePaletteAliases(hue: HuePalette): Record<Stop, DtcgToken<'color', `{${GlobalRefPath<'color'>}}`>> {
  return Object.fromEntries(
    ROLE_STOPS.map((stop) => [stop, createTokenRef('color', `pd.global.color.${hue}.${stop}` as GlobalRefPath<'color'>)])
  ) as Record<Stop, DtcgToken<'color', `{${GlobalRefPath<'color'>}}`>>
}

function buildNeutralPaletteAliases(): Record<NeutralStop, DtcgToken<'color', `{${GlobalRefPath<'color'>}}`>> {
  return Object.fromEntries([
    ['0', createTokenRef('color', 'pd.global.color.white' as GlobalRefPath<'color'>)],
    ...NEUTRAL_STOPS.map((stop) => [stop, createTokenRef('color', `pd.global.color.gray.${stop}` as GlobalRefPath<'color'>)])
  ]) as Record<NeutralStop, DtcgToken<'color', `{${GlobalRefPath<'color'>}}`>>
}

function resolveNeutralStop(stop: NeutralStop): PaletteNeutralRef {
  return `pd.system.color.palette.neutral.${stop}`
}

function resolveStopRef(source: SemanticSource, stop: Stop): SystemColorRef {
  return `${source}.${stop}` as SystemColorRef
}

function buildSemanticBgRole(
  source: SemanticSource,
  solidLight: readonly [Stop, Stop, Stop] = ['600', '700', '800']
) {
  const [lRoot, lHover, lActive] = solidLight
  return {
    subtle: {
      $root: createThemedColor({ light: resolveStopRef(source, '100'), dark: resolveStopRef(source, '1000') }),
      hover: createThemedColor({ light: resolveStopRef(source, '200'), dark: resolveStopRef(source, '900') }),
      active: createThemedColor({ light: resolveStopRef(source, '300'), dark: resolveStopRef(source, '800') })
    },
    solid: {
      $root: createThemedColor({ light: resolveStopRef(source, lRoot), dark: resolveStopRef(source, '700') }),
      hover: createThemedColor({ light: resolveStopRef(source, lHover), dark: resolveStopRef(source, '600') }),
      active: createThemedColor({ light: resolveStopRef(source, lActive), dark: resolveStopRef(source, '800') })
    }
  } as const
}

function buildSemanticFgRole(source: SemanticSource) {
  return {
    $root: createThemedColor({ light: resolveStopRef(source, '700'), dark: resolveStopRef(source, '400') }),
    strong: createThemedColor({ light: resolveStopRef(source, '800'), dark: resolveStopRef(source, '300') }),
    stronger: createThemedColor({ light: resolveStopRef(source, '900'), dark: resolveStopRef(source, '200') })
  } as const
}

function buildSemanticBorderRole(source: SemanticSource) {
  return {
    subtle: createThemedColor({ light: resolveStopRef(source, '300'), dark: resolveStopRef(source, '800') }),
    strong: createThemedColor({ light: resolveStopRef(source, '600'), dark: resolveStopRef(source, '400') })
  } as const
}

export const systemColor = {
  palette: {
    primary: buildRolePaletteAliases('indigo'),
    secondary: buildRolePaletteAliases('blue'),
    neutral: buildNeutralPaletteAliases()
  },
  bg: {
    $root: createThemedColor({ light: resolveNeutralStop('0'), dark: resolveNeutralStop('1200') }),
    subtle: {
      $root: createThemedColor({ light: resolveNeutralStop('50'), dark: resolveNeutralStop('1100') }),
      hover: createThemedColor({ light: resolveNeutralStop('100'), dark: resolveNeutralStop('1000') }),
      active: createThemedColor({ light: resolveNeutralStop('200'), dark: resolveNeutralStop('900') }),
      selected: createThemedColor({ light: resolveNeutralStop('200'), dark: resolveNeutralStop('900') }),
      'selected-hover': createThemedColor({ light: resolveNeutralStop('300'), dark: resolveNeutralStop('800') })
    },
    muted: {
      $root: createThemedColor({ light: resolveNeutralStop('100'), dark: resolveNeutralStop('1000') }),
      hover: createThemedColor({ light: resolveNeutralStop('200'), dark: resolveNeutralStop('900') }),
      active: createThemedColor({ light: resolveNeutralStop('300'), dark: resolveNeutralStop('800') }),
      selected: createThemedColor({ light: resolveNeutralStop('200'), dark: resolveNeutralStop('900') }),
      'selected-hover': createThemedColor({ light: resolveNeutralStop('300'), dark: resolveNeutralStop('800') })
    },
    strong: createThemedColor({ light: resolveNeutralStop('300'), dark: resolveNeutralStop('800') }),
    disabled: createThemedColor({ light: resolveNeutralStop('200'), dark: resolveNeutralStop('1000') }),
    neutral: buildSemanticBgRole('pd.system.color.palette.neutral', ['700', '800', '900']),
    primary: buildSemanticBgRole('pd.system.color.palette.primary'),
    secondary: buildSemanticBgRole('pd.system.color.palette.secondary', ['700', '800', '900']),
    info: buildSemanticBgRole('blue'),
    success: buildSemanticBgRole('green'),
    warning: buildSemanticBgRole('orange'),
    danger: buildSemanticBgRole('red')
  },
  fg: {
    $root: createThemedColor({ light: resolveNeutralStop('1100'), dark: resolveNeutralStop('200') }),
    muted: createThemedColor({ light: resolveNeutralStop('900'), dark: resolveNeutralStop('300') }),
    subtle: createThemedColor({ light: resolveNeutralStop('700'), dark: resolveNeutralStop('400') }),
    disabled: createThemedColor({ light: resolveNeutralStop('500'), dark: resolveNeutralStop('600') }),
    'on-solid': toColorToken('white'),
    neutral: {
      $root: createThemedColor({ light: resolveNeutralStop('1100'), dark: resolveNeutralStop('200') }),
      strong: createThemedColor({ light: resolveNeutralStop('1100'), dark: resolveNeutralStop('200') }),
      stronger: createThemedColor({ light: resolveNeutralStop('1200'), dark: resolveNeutralStop('100') })
    },
    primary: buildSemanticFgRole('pd.system.color.palette.primary'),
    secondary: buildSemanticFgRole('pd.system.color.palette.secondary'),
    info: buildSemanticFgRole('blue'),
    success: buildSemanticFgRole('green'),
    warning: buildSemanticFgRole('orange'),
    danger: buildSemanticFgRole('red')
  },
  border: {
    $root: createThemedColor({ light: resolveNeutralStop('300'), dark: resolveNeutralStop('800') }),
    subtle: createThemedColor({ light: resolveNeutralStop('200'), dark: resolveNeutralStop('900') }),
    strong: createThemedColor({ light: resolveNeutralStop('600'), dark: resolveNeutralStop('400') }),
    disabled: createThemedColor({ light: resolveNeutralStop('200'), dark: resolveNeutralStop('900') }),
    focus: {
      $root: toColorToken('pd.system.color.border.primary.strong'),
      danger: toColorToken('pd.system.color.border.danger.strong'),
      halo: createTokenRef('color', 'pd.system.color.border.focus.$root', {
        'org.pact.alpha': '{pd.system.opacity.halo}'
      }),
      'danger-halo': createTokenRef('color', 'pd.system.color.border.focus.danger', {
        'org.pact.alpha': '{pd.system.opacity.halo}'
      })
    },
    neutral: buildSemanticBorderRole('pd.system.color.palette.neutral'),
    primary: buildSemanticBorderRole('pd.system.color.palette.primary'),
    secondary: buildSemanticBorderRole('pd.system.color.palette.secondary'),
    info: buildSemanticBorderRole('blue'),
    success: buildSemanticBorderRole('green'),
    warning: buildSemanticBorderRole('orange'),
    danger: buildSemanticBorderRole('red')
  },
  shadow: {
    xs: createThemedColor({ light: 'shadow.01', dark: 'shadow.06' }),
    sm: createThemedColor({ light: 'shadow.02', dark: 'shadow.07' }),
    md: createThemedColor({ light: 'shadow.03', dark: 'shadow.08' }),
    lg: createThemedColor({ light: 'shadow.04', dark: 'shadow.09' }),
    xl: createThemedColor({ light: 'shadow.05', dark: 'shadow.10' })
  }
} as const
