import { colorMap, dim } from './helpers.ts'

type AlertSemanticColor = 'info' | 'success' | 'warning' | 'danger'

function semanticColor(color: AlertSemanticColor) {
  return colorMap({
    bg: `pd.system.color.${color}.subtle`,
    border: `pd.system.color.${color}.border.$root`,
    text: `pd.system.color.on-${color}.subtle`,
    icon: `pd.system.color.${color}.text.$root`,
    'close-hover': `pd.system.color.${color}.muted`,
    'solid-bg': `pd.system.color.${color}.$root`,
    'solid-text': `pd.system.color.on-${color}.$root`,
    'solid-close-hover': `pd.system.color.${color}.strong`,
    'outline-text': `pd.system.color.${color}.text.$root`,
    'outline-close-hover': `pd.system.color.${color}.subtle`
  })
}

export const alertTokens = {
  container: {
    'padding-x': dim('pd.system.spacing.lg'),
    'padding-y': dim('pd.system.spacing.md'),
    gap: dim('pd.system.spacing.md'),
    radius: dim('pd.system.radius.sm')
  },
  icon: {
    size: dim('pd.system.size.icon.sm')
  },
  color: {
    info: semanticColor('info'),
    success: semanticColor('success'),
    warning: semanticColor('warning'),
    danger: semanticColor('danger')
  }
} as const
