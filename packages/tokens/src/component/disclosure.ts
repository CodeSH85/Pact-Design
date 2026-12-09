import { foundationRefs } from '../system/index.ts'

const { refColor, refColorMap, refDimension, refDimensionMap } = foundationRefs

export const disclosureTokens = {
  container: {
    radius: refDimension('pd.system.radius.sm'),
    gap: refDimension('pd.system.spacing.xs'),
    bg: refColor('pd.system.color.surface.layer-1.$root'),
    border: refColor('pd.system.color.border.$root'),
    divider: refColor('pd.system.color.border.subtle')
  },
  trigger: {
    height: refDimensionMap({
      $root: 'pd.system.size.control.md',
      sm: 'pd.system.size.control.sm',
      md: 'pd.system.size.control.md',
      lg: 'pd.system.size.control.lg'
    }),
    'padding-x': refDimensionMap({
      $root: 'pd.system.spacing.md',
      sm: 'pd.system.spacing.sm',
      md: 'pd.system.spacing.md',
      lg: 'pd.system.spacing.lg'
    }),
    gap: refDimension('pd.system.spacing.sm'),
    radius: refDimension('pd.system.radius.xs'),
    text: refColorMap({
      $root: 'pd.system.color.fg.$root',
      disabled: 'pd.system.color.fg.disabled'
    }),
    bg: refColorMap({
      hover: 'pd.system.color.surface.hover',
      active: 'pd.system.color.surface.active'
    })
  },
  chevron: {
    size: refDimensionMap({
      $root: 'pd.system.size.icon.sm',
      sm: 'pd.system.size.icon.xs',
      md: 'pd.system.size.icon.sm',
      lg: 'pd.system.size.icon.sm'
    })
  },
  panel: {
    'padding-x': refDimension('pd.system.spacing.md'),
    'padding-y': refDimension('pd.system.spacing.sm'),
    indent: refDimensionMap({
      sm: 'pd.system.spacing.md',
      md: 'pd.system.spacing.xl',
      lg: 'pd.system.spacing.3xl'
    }),
    text: refColor('pd.system.color.fg.muted')
  }
} as const
