import { dim, dimMap, zIndexRef } from './helpers.ts'

export const badgeTokens = {
  radius: dim('pd.system.radius.full'),
  dot: {
    size: dimMap({
      xs: 'pd.system.spacing.sm',
      sm: 'pd.system.size.2xs',
      md: 'pd.system.size.icon.xs'
    })
  },
  anchored: {
    size: dimMap({
      xs: 'pd.system.size.xs',
      sm: 'pd.system.size.sm',
      md: 'pd.system.size.md'
    }),
    'z-index': zIndexRef('pd.system.elevation.z.docked')
  }
} as const
