import { colorMap, dim, shadowRef, zIndexRef } from './helpers.ts'

type ToastSemanticColor = 'info' | 'success' | 'warning' | 'danger'

function semanticColor(color: ToastSemanticColor) {
  return colorMap({
    bg: `pd.system.color.${color}.subtle`,
    border: `pd.system.color.${color}.border.$root`,
    text: `pd.system.color.on-${color}.subtle`,
    icon: `pd.system.color.${color}.text.$root`,
    'close-hover': `pd.system.color.${color}.muted`,
    'solid-bg': `pd.system.color.${color}.$root`,
    'solid-text': `pd.system.color.on-${color}.$root`,
    'solid-close-hover': `pd.system.color.${color}.strong`,
    'outline-bg': 'pd.system.color.surface.elevated',
    'outline-text': `pd.system.color.${color}.text.$root`,
    'outline-close-hover': `pd.system.color.${color}.subtle`
  })
}

export const toastTokens = {
  container: {
    'max-width': dim('pd.global.size.16'),
    padding: dim('pd.system.spacing.md'),
    gap: dim('pd.system.spacing.sm'),
    radius: dim('pd.system.radius.md'),
    shadow: shadowRef('pd.system.elevation.lg'),
    'z-index': zIndexRef('pd.system.elevation.z.toast')
  },
  color: {
    neutral: colorMap({
      bg: 'pd.system.color.surface.elevated',
      border: 'pd.system.color.border.$root',
      text: 'pd.system.color.fg.$root',
      icon: 'pd.system.color.fg.subtle',
      'close-hover': 'pd.system.color.surface.layer-2.hover',
      'solid-bg': 'pd.system.color.neutral.$root',
      'solid-text': 'pd.system.color.on-neutral.$root',
      'solid-close-hover': 'pd.system.color.neutral.strong',
      'outline-bg': 'pd.system.color.surface.elevated',
      'outline-text': 'pd.system.color.fg.$root',
      'outline-close-hover': 'pd.system.color.surface.layer-2.hover'
    }),
    info: semanticColor('info'),
    success: semanticColor('success'),
    warning: semanticColor('warning'),
    danger: semanticColor('danger')
  }
} as const
