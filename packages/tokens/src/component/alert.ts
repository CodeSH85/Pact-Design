import { dim } from './helpers.ts'

export const alertTokens = {
  container: {
    'padding-x': dim('pd.system.spacing.lg'),
    'padding-y': dim('pd.system.spacing.md'),
    gap: dim('pd.system.spacing.md'),
    radius: dim('pd.system.radius.sm')
  },
  icon: {
    size: dim('pd.system.size.icon.sm')
  }
} as const
