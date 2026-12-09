import {
  createColorLiteralToken,
  createTokenRef,
  createTokenRefMap,
  type DtcgToken,
  type TypedTokenPath
} from './tokens.ts'

export type ColorRefInput<Tree> = TypedTokenPath<Tree, 'color'> | 'transparent'

export interface ScopedRefBuilders<Tree> {
  refColor: (input: ColorRefInput<Tree>, extensions?: Record<string, unknown>) => DtcgToken<'color', string>
  refColorMap: <K extends string>(entries: Record<K, ColorRefInput<Tree>>) => Record<K, DtcgToken<'color', string>>
  refDimension: <P extends TypedTokenPath<Tree, 'dimension'>>(path: P) => DtcgToken<'dimension', `{${P}}`>
  refDimensionMap: <K extends string, P extends TypedTokenPath<Tree, 'dimension'>>(
    entries: Record<K, P>
  ) => Record<K, DtcgToken<'dimension', `{${P}}`>>
  refDuration: <P extends TypedTokenPath<Tree, 'duration'>>(path: P) => DtcgToken<'duration', `{${P}}`>
  refDurationMap: <K extends string, P extends TypedTokenPath<Tree, 'duration'>>(
    entries: Record<K, P>
  ) => Record<K, DtcgToken<'duration', `{${P}}`>>
  refNumber: <P extends TypedTokenPath<Tree, 'number'>>(path: P) => DtcgToken<'number', `{${P}}`>
  refNumberMap: <K extends string, P extends TypedTokenPath<Tree, 'number'>>(
    entries: Record<K, P>
  ) => Record<K, DtcgToken<'number', `{${P}}`>>
  refShadow: <P extends TypedTokenPath<Tree, 'shadow'>>(path: P) => DtcgToken<'shadow', `{${P}}`>
  refShadowMap: <K extends string, P extends TypedTokenPath<Tree, 'shadow'>>(
    entries: Record<K, P>
  ) => Record<K, DtcgToken<'shadow', `{${P}}`>>
  refStrokeStyle: <P extends TypedTokenPath<Tree, 'strokeStyle'>>(path: P) => DtcgToken<'strokeStyle', `{${P}}`>
  refCubicBezierMap: <K extends string, P extends TypedTokenPath<Tree, 'cubicBezier'>>(
    entries: Record<K, P>
  ) => Record<K, DtcgToken<'cubicBezier', `{${P}}`>>
  refFontFamilyMap: <K extends string, P extends TypedTokenPath<Tree, 'fontFamily'>>(
    entries: Record<K, P>
  ) => Record<K, DtcgToken<'fontFamily', `{${P}}`>>
  refFontWeightMap: <K extends string, P extends TypedTokenPath<Tree, 'fontWeight'>>(
    entries: Record<K, P>
  ) => Record<K, DtcgToken<'fontWeight', `{${P}}`>>
}

/**
 * Creates a set of compile-time-checked token reference builders scoped to `Tree`.
 */
export function createScopedRefBuilders<Tree>(): ScopedRefBuilders<Tree> {
  const refColor: ScopedRefBuilders<Tree>['refColor'] = (input, extensions) =>
    input === 'transparent'
      ? createColorLiteralToken('transparent')
      : createTokenRef('color', input, extensions)

  return {
    refColor,
    refColorMap: <K extends string>(entries: Record<K, ColorRefInput<Tree>>) =>
      Object.fromEntries(
        Object.entries(entries).map(([k, v]) => [k, refColor(v as ColorRefInput<Tree>)])
      ) as Record<K, DtcgToken<'color', string>>,
    refDimension: (path) => createTokenRef('dimension', path),
    refDimensionMap: (entries) => createTokenRefMap('dimension', entries),
    refDuration: (path) => createTokenRef('duration', path),
    refDurationMap: (entries) => createTokenRefMap('duration', entries),
    refNumber: (path) => createTokenRef('number', path),
    refNumberMap: (entries) => createTokenRefMap('number', entries),
    refShadow: (path) => createTokenRef('shadow', path),
    refShadowMap: (entries) => createTokenRefMap('shadow', entries),
    refStrokeStyle: (path) => createTokenRef('strokeStyle', path),
    refCubicBezierMap: (entries) => createTokenRefMap('cubicBezier', entries),
    refFontFamilyMap: (entries) => createTokenRefMap('fontFamily', entries),
    refFontWeightMap: (entries) => createTokenRefMap('fontWeight', entries)
  }
}
