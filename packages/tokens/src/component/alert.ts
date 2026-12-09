import { foundationRefs } from '../system/index.ts'

const { refDimension } = foundationRefs

export const alertTokens = {
  container: {
    'padding-x': refDimension('pd.system.spacing.lg'),
    'padding-y': refDimension('pd.system.spacing.md'),
    gap: refDimension('pd.system.spacing.md'),
    radius: refDimension('pd.system.radius.sm')
  },
  icon: {
    size: refDimension('pd.system.size.icon.sm')
  }
} as const
