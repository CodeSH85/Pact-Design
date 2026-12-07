import { dim, shadowRef, zIndexRef } from './helpers.ts'

export const toastTokens = {
  container: {
    'max-width': dim('pd.global.size.16'),
    padding: dim('pd.system.spacing.md'),
    gap: dim('pd.system.spacing.sm'),
    radius: dim('pd.system.radius.md'),
    shadow: shadowRef('pd.system.elevation.lg'),
    'z-index': zIndexRef('pd.system.elevation.z.toast')
  }
} as const
