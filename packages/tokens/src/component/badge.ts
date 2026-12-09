import { foundationRefs } from '../system/index.ts'

const { refDimension, refDimensionMap, refNumber } = foundationRefs

export const badgeTokens = {
  radius: refDimension('pd.system.radius.full'),
  dot: {
    size: refDimensionMap({
      xs: 'pd.system.spacing.sm',
      sm: 'pd.system.size.2xs',
      md: 'pd.system.size.icon.xs'
    })
  },
  anchored: {
    size: refDimensionMap({
      xs: 'pd.system.size.xs',
      sm: 'pd.system.size.sm',
      md: 'pd.system.size.md'
    }),
    'z-index': refNumber('pd.system.elevation.z.docked')
  }
} as const
