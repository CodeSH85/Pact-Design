import { oklchToHex } from '../../utils/color.js'

export type DtcgType =
  | 'color'
  | 'dimension'
  | 'duration'
  | 'fontFamily'
  | 'fontWeight'
  | 'number'
  | 'strokeStyle'
  | 'cubicBezier'
  | 'typography'
  | 'shadow'

export interface OklchColorValue {
  colorSpace: 'oklch'
  components: [number, number, number]
  alpha: number
  hex: string
}

export interface DimensionValue {
  value: number
  unit: 'px' | 'rem' | 'em'
}

export interface DurationValue {
  value: number
  unit: 'ms' | 's'
}

export interface TypographyValue {
  fontFamily: string
  fontSize: string
  fontWeight: string
  lineHeight: string
  letterSpacing: string
}

export interface ShadowValue {
  offsetX: string
  offsetY: string
  blur: string
  spread: string
  color: string
}

export interface DtcgToken<T extends DtcgType = DtcgType, V = unknown> {
  $value: V
  $type: T
  $description?: string
  $extensions?: Record<string, unknown>
}

export interface ThemedToken<T extends DtcgToken = DtcgToken> {
  readonly __themed: true
  readonly light: T
  readonly dark: T
}

export type TokenLeaf = DtcgToken | ThemedToken

export interface TokenGroup {
  [key: string]: TokenLeaf | TokenGroup
}

/**
 * Extracts all leaf dot-paths from a nested token tree (including `ThemedToken` and `$root` leaves).
 */
export type TokenPath<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends TokenLeaf
    ? `${Prefix}${K}`
    : T[K] extends Record<string, unknown>
      ? TokenPath<T[K], `${Prefix}${K}.`>
      : never
}[keyof T & string]

/**
 * Extracts only leaf dot-paths whose `$type` matches `TargetType`.
 */
export type TypedTokenPath<T, TargetType extends DtcgType, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends
    | DtcgToken<TargetType, unknown>
    | ThemedToken<DtcgToken<TargetType, unknown>>
    ? `${Prefix}${K}`
    : T[K] extends TokenLeaf
      ? never
      : T[K] extends Record<string, unknown>
        ? TypedTokenPath<T[K], TargetType, `${Prefix}${K}.`>
        : never
}[keyof T & string]

export type OklchTuple = readonly [number, number, number] | readonly [number, number, number, number]

export const createOklchToken = (
  l: number,
  c: number,
  h: number,
  alpha = 1
): DtcgToken<'color', OklchColorValue> => ({
  $value: {
    colorSpace: 'oklch',
    components: [l, c, h],
    alpha,
    hex: oklchToHex(l, c, h) ?? '#000000'
  },
  $type: 'color'
})

export const createColorLiteralToken = (value: string): DtcgToken<'color', string> => ({
  $value: value,
  $type: 'color'
})

export const createPxToken = (value: number): DtcgToken<'dimension', DimensionValue> => ({
  $value: { unit: 'px', value },
  $type: 'dimension'
})

export const createRemToken = (value: number): DtcgToken<'dimension', DimensionValue> => ({
  $value: { unit: 'rem', value },
  $type: 'dimension'
})

export const createEmToken = (value: number): DtcgToken<'dimension', DimensionValue> => ({
  $value: { unit: 'em', value },
  $type: 'dimension'
})

export const createMsToken = (value: number): DtcgToken<'duration', DurationValue> => ({
  $value: { unit: 'ms', value },
  $type: 'duration'
})

export const createNumberToken = (value: number): DtcgToken<'number', number> => ({
  $value: value,
  $type: 'number'
})

export const createStrokeStyleToken = (value: string): DtcgToken<'strokeStyle', string> => ({
  $value: value,
  $type: 'strokeStyle'
})

export const createCubicBezierToken = (
  x1: number,
  y1: number,
  x2: number,
  y2: number
): DtcgToken<'cubicBezier', [number, number, number, number]> => ({
  $value: [x1, y1, x2, y2],
  $type: 'cubicBezier'
})

export const createFontFamilyToken = (...fonts: string[]): DtcgToken<'fontFamily', string[]> => ({
  $value: fonts,
  $type: 'fontFamily'
})

export const createFontWeightToken = (value: number): DtcgToken<'fontWeight', number> => ({
  $value: value,
  $type: 'fontWeight'
})

export const createTypographyToken = (value: TypographyValue): DtcgToken<'typography', TypographyValue> => ({
  $value: value,
  $type: 'typography'
})

export const createShadowToken = (value: ShadowValue): DtcgToken<'shadow', ShadowValue> => ({
  $value: value,
  $type: 'shadow'
})

export function buildTokenScale<K extends string, V, T>(
  entries: Record<K, V>,
  builder: (value: V, key: K) => T
): Record<K, T> {
  return Object.fromEntries(
    Object.entries(entries).map(([k, v]) => [k, builder(v as V, k as K)])
  ) as Record<K, T>
}

export function buildOklchPalette<K extends string>(
  stops: Record<K, OklchTuple>
): Record<K, DtcgToken<'color', OklchColorValue>> {
  return buildTokenScale(stops, (tuple) => createOklchToken(tuple[0], tuple[1], tuple[2], tuple[3] ?? 1))
}

export function createTokenRef<T extends DtcgType, P extends string = string>(
  type: T,
  path: P,
  extensions?: Record<string, unknown>
): DtcgToken<T, `{${P}}`> {
  const token: DtcgToken<T, `{${P}}`> = {
    $value: `{${path}}`,
    $type: type
  }
  if (extensions) {
    token.$extensions = extensions
  }
  return token
}

export function createTokenRefMap<T extends DtcgType, K extends string, P extends string>(
  type: T,
  entries: Record<K, P>
): Record<K, DtcgToken<T, `{${P}}`>> {
  return Object.fromEntries(
    Object.entries(entries).map(([k, p]) => [k, createTokenRef(type, p as P)])
  ) as Record<K, DtcgToken<T, `{${P}}`>>
}

export function createThemedToken<T extends DtcgToken>(light: T, dark: T): ThemedToken<T> {
  return {
    __themed: true,
    light,
    dark
  }
}

export function isThemedToken(node: unknown): node is ThemedToken {
  return (
    !!node &&
    typeof node === 'object' &&
    '__themed' in node &&
    (node as ThemedToken).__themed === true
  )
}

export function isDtcgToken(node: unknown): node is DtcgToken {
  return (
    !!node &&
    typeof node === 'object' &&
    !Array.isArray(node) &&
    '$value' in node &&
    '$type' in node
  )
}
