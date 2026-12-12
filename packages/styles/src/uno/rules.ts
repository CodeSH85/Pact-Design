export interface TokenMetaEntry {
  name: string
  path: string[]
  $type?: string
  value?: string
}

export const UNO_SLOTS = [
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
] as const

export type UnoSlot = (typeof UNO_SLOTS)[number]

export interface UnoRule {
  slots: UnoSlot[]
  keyFrom?: 'tier' | 'category' | 'category-sub' | 'sub-kebab' | 'self'
  prefix?: string
  defaultFor?: string
  extraKeys?: string[]
  typographyTuple?: boolean
  /**
   * Emits the resolved literal CSS value (e.g. `768px`, `24rem`) instead of `var(--*)`.
   * Required for media/container query theme slots (`breakpoints`, `containers`).
   */
  rawValue?: boolean
}

export type UnoRuleConfig = UnoRule | UnoRule[]
export type UnoRuleResolution = false | UnoRuleConfig | undefined

const GLOBAL_OMITTED_CATEGORIES = new Set([
  'border',
  'layout',
  'radius',
  'elevation',
  'motion',
  'opacity',
  'size',
  'spacing'
])

const GLOBAL_FONT_RULES: Record<string, UnoRuleConfig | false> = {
  family: false,
  size: { slots: ['fontSize'], keyFrom: 'category-sub', prefix: 'size-' },
  weight: { slots: ['fontWeight'], keyFrom: 'category-sub' },
  'line-height': { slots: ['lineHeight'], keyFrom: 'category-sub' },
  'letter-spacing': { slots: ['letterSpacing'], keyFrom: 'category-sub' }
}

const SYSTEM_COLOR_RULES: Record<string, UnoRuleConfig | false> = {
  palette: false,
  shadow: false
}

const SYSTEM_SUB_RULES: Record<string, UnoRuleConfig | false> = {
  'border.width': {
    slots: ['borderWidth', 'lineWidth', 'ringWidth'],
    keyFrom: 'category-sub',
    defaultFor: 'sm'
  },
  'border.focus': false,
  'size.control': {
    slots: ['spacing', 'height', 'minHeight', 'width'],
    keyFrom: 'category-sub',
    prefix: 'control-'
  },
  'size.icon': {
    slots: ['spacing', 'width', 'height'],
    keyFrom: 'category-sub',
    prefix: 'icon-'
  },
  'elevation.focus': { slots: ['boxShadow'], keyFrom: 'category' },
  'elevation.z': { slots: ['zIndex'], keyFrom: 'category-sub' },
  'layout.breakpoint': { slots: ['breakpoints'], keyFrom: 'category-sub', rawValue: true },
  'layout.container': { slots: ['containers'], keyFrom: 'category-sub', rawValue: true },
  'motion.duration': { slots: ['duration'], keyFrom: 'category-sub' },
  'font.family': { slots: ['fontFamily'], keyFrom: 'category-sub' },
  'font.weight': { slots: ['fontWeight'], keyFrom: 'category-sub' }
}

const SYSTEM_RULES: Record<string, UnoRuleConfig | false> = {
  radius: { slots: ['borderRadius'], keyFrom: 'category' },
  spacing: { slots: ['spacing'], keyFrom: 'category' },
  size: [
    { slots: ['width', 'height'], keyFrom: 'category' },
    { slots: ['width', 'height'], keyFrom: 'category', prefix: 'size-' }
  ],
  elevation: { slots: ['boxShadow'], keyFrom: 'category', prefix: 'elevation-' },
  font: { slots: ['fontSize'], keyFrom: 'category', typographyTuple: true },
  opacity: { slots: ['opacity'], keyFrom: 'category' }
}

/**
 * Strips the leading `pd` root namespace from canonical token paths.
 */
export function normalizeTokenPath(path: string[]): string[] {
  return path[0] === 'pd' ? path.slice(1) : path
}

/**
 * Resolves the UnoCSS theme mapping rule(s) for a token metadata entry.
 * - Returns `false` for tokens intentionally omitted from UnoCSS (CSS-only).
 * - Returns `undefined` for unrecognized tokens so the build fails fast.
 */
export function resolveUnoRule(token: TokenMetaEntry): UnoRuleResolution {
  const path = normalizeTokenPath(token.path)
  const [tier, category, sub, ...tail] = path

  if (tier === 'global') {
    if (category === 'font') return GLOBAL_FONT_RULES[sub]
    if (GLOBAL_OMITTED_CATEGORIES.has(category)) return false
    if (category === 'color') {
      return path.length === 3
        ? { slots: ['colors'], keyFrom: 'category' }
        : { slots: ['colors'], keyFrom: 'sub-kebab' }
    }
    return undefined
  }

  if (tier === 'system') {
    if (category === 'color') {
      if (sub in SYSTEM_COLOR_RULES) return SYSTEM_COLOR_RULES[sub]
      if (sub === 'bg') {
        return tail.length === 0
          ? { slots: ['colors'], keyFrom: 'category-sub', extraKeys: ['default', 'bg'] }
          : { slots: ['colors'], keyFrom: 'category-sub' }
      }
      if (sub === 'fg') {
        return tail.length === 0
          ? { slots: ['colors'], keyFrom: 'category', extraKeys: ['fg-default'] }
          : { slots: ['colors'], keyFrom: 'category' }
      }
      if (sub === 'border') {
        return tail.length === 0
          ? { slots: ['borderColor', 'ringColor', 'outlineColor'], keyFrom: 'category-sub', extraKeys: ['default'] }
          : { slots: ['borderColor', 'ringColor', 'outlineColor'], keyFrom: 'category-sub' }
      }
      return undefined
    }

    if (category === 'motion' && sub === 'easing') {
      return tail.length === 0
        ? { slots: ['easing'], extraKeys: ['default', 'DEFAULT'] }
        : { slots: ['easing'], keyFrom: 'category-sub' }
    }

    const compound = sub ? SYSTEM_SUB_RULES[`${category}.${sub}`] : undefined
    if (compound !== undefined) return compound
    return SYSTEM_RULES[category]
  }

  // Component tokens are CSS implementation details for @pact-design/styles, not utility-class API.
  if (tier === 'component') {
    return false
  }

  return undefined
}
