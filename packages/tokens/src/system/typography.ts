import { createTypographyToken } from '../builders/index.ts'
import { globalRefs, type GlobalRefPath } from '../global/index.ts'
import type { globalFont } from '../global/typography.ts'

type FontFamilyName = keyof typeof globalFont.family
type FontSizeStep = keyof typeof globalFont.size
type FontWeightName = 'normal' | 'medium' | 'bold'
type LineHeightStep = keyof typeof globalFont['line-height']
type LetterSpacingStep = keyof typeof globalFont['letter-spacing']

function buildTypeStyle(
  size: FontSizeStep,
  weight: FontWeightName,
  lineHeight: LineHeightStep,
  letterSpacing: LetterSpacingStep,
  family: FontFamilyName = 'sans'
) {
  const sizePath: GlobalRefPath<'dimension'> = `pd.global.font.size.${size}`
  const lhPath: GlobalRefPath<'number'> = `pd.global.font.line-height.${lineHeight}`
  const lsPath: GlobalRefPath<'dimension'> = `pd.global.font.letter-spacing.${letterSpacing}`

  return createTypographyToken({
    fontFamily: `{pd.system.font.family.${family}}`,
    fontSize: `{${sizePath}}`,
    fontWeight: `{pd.system.font.weight.${weight}}`,
    lineHeight: `{${lhPath}}`,
    letterSpacing: `{${lsPath}}`
  })
}

function buildHeadingStyle(
  size: FontSizeStep,
  lineHeight: LineHeightStep,
  letterSpacing: LetterSpacingStep
) {
  return {
    $root: buildTypeStyle(size, 'bold', lineHeight, letterSpacing),
    normal: buildTypeStyle(size, 'normal', lineHeight, letterSpacing),
    medium: buildTypeStyle(size, 'medium', lineHeight, letterSpacing)
  } as const
}

export const systemFont = {
  family: globalRefs.refFontFamilyMap({
    sans: 'pd.global.font.family.sans',
    mono: 'pd.global.font.family.mono'
  }),
  weight: globalRefs.refFontWeightMap({
    normal: 'pd.global.font.weight.02',
    medium: 'pd.global.font.weight.03',
    bold: 'pd.global.font.weight.04'
  }),
  display: {
    sm: buildTypeStyle('11', 'bold', '02', '03'),
    md: buildTypeStyle('12', 'bold', '01', '02')
  },
  heading: {
    xs: buildHeadingStyle('05', '06', '05'),
    sm: buildHeadingStyle('06', '06', '04'),
    md: buildHeadingStyle('07', '05', '04'),
    lg: buildHeadingStyle('08', '04', '04'),
    xl: buildHeadingStyle('10', '03', '03')
  },
  body: {
    sm: buildTypeStyle('04', 'normal', '08', '05'),
    md: buildTypeStyle('05', 'normal', '08', '05'),
    lg: buildTypeStyle('06', 'normal', '09', '05')
  },
  label: {
    xs: buildTypeStyle('03', 'normal', '05', '07'),
    sm: buildTypeStyle('04', 'normal', '05', '06'),
    md: buildTypeStyle('05', 'normal', '05', '05'),
    lg: buildTypeStyle('06', 'normal', '05', '05')
  },
  caption: {
    sm: buildTypeStyle('02', 'normal', '06', '07'),
    md: buildTypeStyle('03', 'normal', '06', '06')
  },
  mono: {
    xs: buildTypeStyle('03', 'normal', '06', '05', 'mono'),
    sm: buildTypeStyle('04', 'normal', '06', '05', 'mono')
  }
} as const
