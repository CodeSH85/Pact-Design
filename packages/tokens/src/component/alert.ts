import { colorMap, dim } from './helpers.ts'

type AlertSemanticTone = 'info' | 'success' | 'warning' | 'danger'

function semanticTone(tone: AlertSemanticTone) {
  return colorMap({
    bg: `pd.system.color.${tone}.subtle`,
    border: `pd.system.color.${tone}.border.$root`,
    text: `pd.system.color.on-${tone}.subtle`,
    icon: `pd.system.color.${tone}.text.$root`,
    'close-hover': `pd.system.color.${tone}.muted`,
    'solid-bg': `pd.system.color.${tone}.$root`,
    'solid-text': `pd.system.color.on-${tone}.$root`,
    'solid-close-hover': `pd.system.color.${tone}.strong`,
    'outline-text': `pd.system.color.${tone}.text.$root`,
    'outline-close-hover': `pd.system.color.${tone}.subtle`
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
  tone: {
    info: semanticTone('info'),
    success: semanticTone('success'),
    warning: semanticTone('warning'),
    danger: semanticTone('danger')
  }
} as const
