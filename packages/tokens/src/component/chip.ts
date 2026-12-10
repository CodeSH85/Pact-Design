import { foundationRefs } from '../system/index.ts'

const { refDimension, refDimensionMap } = foundationRefs

export const chipTokens = {
  radius: refDimension('pd.system.radius.2xs'),
  height: refDimensionMap({
    xs: 'pd.system.size.sm',
    sm: 'pd.system.size.md',
    md: 'pd.system.size.control.sm'
  }),
  'padding-x': refDimensionMap({
    xs: 'pd.system.spacing.xs',
    sm: 'pd.system.spacing.sm',
    md: 'pd.system.spacing.md'
  }),
  gap: refDimensionMap({
    xs: 'pd.system.spacing.2xs',
    sm: 'pd.system.spacing.2xs',
    md: 'pd.system.spacing.xs'
  }),
  icon: {
    size: refDimensionMap({
      xs: 'pd.system.size.icon.xs',
      sm: 'pd.system.size.icon.xs',
      md: 'pd.system.size.icon.sm'
    })
  },
  dot: {
    size: refDimension('pd.system.size.3xs')
  }
} as const
