import { createThemedToken } from '../builders/index.ts'
import { foundationRefs } from '../system/index.ts'

const { refColor, refDimension, refDimensionMap, refNumber, refShadow } = foundationRefs

export const modalTokens = {
  overlay: {
    padding: refDimension('pd.system.spacing.md'),
    bg: createThemedToken(refColor('pd.global.color.scrim.01'), refColor('pd.global.color.scrim.02')),
    'z-index': refNumber('pd.system.elevation.z.modal')
  },
  content: {
    'max-width': refDimensionMap({
      sm: 'pd.global.size.16',
      md: 'pd.global.size.17',
      lg: 'pd.global.size.18',
      xl: 'pd.global.size.19'
    }),
    padding: refDimension('pd.system.spacing.lg'),
    gap: refDimension('pd.system.spacing.md'),
    radius: refDimension('pd.system.radius.md'),
    bg: refColor('pd.system.color.bg.$root'),
    text: refColor('pd.system.color.fg.$root'),
    border: refColor('pd.system.color.border.$root'),
    shadow: refShadow('pd.system.elevation.xl')
  },
  header: {
    gap: refDimension('pd.system.spacing.md'),
    'padding-bottom': refDimension('pd.system.spacing.xs'),
    border: refColor('pd.system.color.border.subtle')
  },
  footer: {
    gap: refDimension('pd.system.spacing.sm'),
    'padding-top': refDimension('pd.system.spacing.xs'),
    border: refColor('pd.system.color.border.subtle')
  }
} as const
