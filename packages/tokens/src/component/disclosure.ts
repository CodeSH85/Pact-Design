import { colorMap, colorRef, dim, dimMap } from './helpers.ts'

export const disclosureTokens = {
  container: {
    radius: dim('pd.system.radius.sm'),
    gap: dim('pd.system.spacing.xs'),
    bg: colorRef('pd.system.color.surface.layer-1.$root'),
    border: colorRef('pd.system.color.border.$root'),
    divider: colorRef('pd.system.color.border.subtle')
  },
  trigger: {
    height: dimMap({
      $root: 'pd.system.size.control.md',
      sm: 'pd.system.size.control.sm',
      md: 'pd.system.size.control.md',
      lg: 'pd.system.size.control.lg'
    }),
    'padding-x': dimMap({
      $root: 'pd.system.spacing.md',
      sm: 'pd.system.spacing.sm',
      md: 'pd.system.spacing.md',
      lg: 'pd.system.spacing.lg'
    }),
    gap: dim('pd.system.spacing.sm'),
    radius: dim('pd.system.radius.xs'),
    text: colorMap({
      $root: 'pd.system.color.fg.$root',
      disabled: 'pd.system.color.fg.disabled'
    }),
    bg: colorMap({
      hover: 'pd.system.color.surface.hover',
      active: 'pd.system.color.surface.active'
    })
  },
  chevron: {
    size: dimMap({
      $root: 'pd.system.size.icon.sm',
      sm: 'pd.system.size.icon.xs',
      md: 'pd.system.size.icon.sm',
      lg: 'pd.system.size.icon.sm'
    })
  },
  panel: {
    'padding-x': dim('pd.system.spacing.md'),
    'padding-y': dim('pd.system.spacing.sm'),
    indent: dimMap({
      sm: 'pd.system.spacing.md',
      md: 'pd.system.spacing.xl',
      lg: 'pd.system.spacing.3xl'
    }),
    text: colorRef('pd.system.color.fg.muted')
  }
} as const
