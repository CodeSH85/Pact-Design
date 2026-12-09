import { foundationRefs } from '../system/index.ts'

const { refDimension, refNumber, refShadow } = foundationRefs

export const toastTokens = {
  container: {
    'max-width': refDimension('pd.global.size.16'),
    padding: refDimension('pd.system.spacing.md'),
    gap: refDimension('pd.system.spacing.sm'),
    radius: refDimension('pd.system.radius.md'),
    shadow: refShadow('pd.system.elevation.lg'),
    'z-index': refNumber('pd.system.elevation.z.toast')
  }
} as const
