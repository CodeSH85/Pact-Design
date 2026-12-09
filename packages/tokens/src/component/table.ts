import { foundationRefs } from '../system/index.ts'

const { refColor, refColorMap, refDimension, refDimensionMap, refNumber } = foundationRefs

export const tableTokens = {
  container: {
    radius: refDimension('pd.system.radius.sm'),
    bg: refColor('pd.system.color.surface.layer-1.$root'),
    border: refColor('pd.system.color.border.$root')
  },
  header: {
    height: refDimensionMap({
      sm: 'pd.system.size.lg',
      md: 'pd.system.size.xl',
      lg: 'pd.system.size.2xl'
    }),
    'padding-y': refDimensionMap({
      sm: 'pd.system.spacing.2xs',
      md: 'pd.system.spacing.xs',
      lg: 'pd.system.spacing.sm'
    }),
    gap: refDimension('pd.system.spacing.2xs'),
    bg: refColorMap({
      $root: 'pd.system.color.surface.layer-2.$root',
      hover: 'pd.system.color.surface.layer-2.hover'
    }),
    text: refColorMap({
      $root: 'pd.system.color.fg.subtle',
      hover: 'pd.system.color.fg.$root',
      active: 'pd.system.color.fg.$root'
    }),
    border: refColor('pd.system.color.border.$root'),
    icon: refColorMap({
      $root: 'pd.system.color.fg.disabled',
      hover: 'pd.system.color.fg.subtle',
      active: 'pd.system.color.primary.text.$root'
    }),
    'z-index': refNumber('pd.system.elevation.z.docked')
  },
  row: {
    height: refDimensionMap({
      sm: 'pd.system.size.lg',
      md: 'pd.system.size.2xl',
      lg: 'pd.system.size.3xl'
    }),
    bg: refColorMap({
      $root: 'pd.system.color.surface.layer-1.$root',
      hover: 'pd.system.color.surface.layer-1.hover',
      selected: 'pd.system.color.surface.layer-1.selected.$root',
      'selected-hover': 'pd.system.color.surface.layer-1.selected.hover'
    }),
    striped: {
      bg: refColorMap({
        $root: 'pd.system.color.surface.layer-2.$root',
        hover: 'pd.system.color.surface.layer-2.hover',
        selected: 'pd.system.color.surface.layer-2.selected.$root',
        'selected-hover': 'pd.system.color.surface.layer-2.selected.hover'
      })
    },
    text: refColorMap({
      $root: 'pd.system.color.fg.$root',
      disabled: 'pd.system.color.fg.disabled'
    }),
    border: refColor('pd.system.color.border.subtle')
  },
  cell: {
    'padding-x': refDimensionMap({
      sm: 'pd.system.spacing.xs',
      md: 'pd.system.spacing.sm',
      lg: 'pd.system.spacing.md'
    }),
    'padding-y': refDimensionMap({
      sm: 'pd.system.spacing.2xs',
      md: 'pd.system.spacing.xs',
      lg: 'pd.system.spacing.sm'
    }),
    border: refColor('pd.system.color.border.subtle')
  },
  selection: {
    width: refDimension('pd.system.size.2xl'),
    'padding-x': refDimension('pd.system.spacing.xs')
  },
  resizer: {
    width: refDimension('pd.system.size.2xs'),
    bg: refColorMap({
      hover: 'pd.system.color.border.strong',
      active: 'pd.system.color.border.focus.$root'
    }),
    'z-index': refNumber('pd.system.elevation.z.docked')
  },
  footer: {
    bg: refColor('pd.system.color.surface.layer-2.$root'),
    border: refColor('pd.system.color.border.$root')
  },
  empty: {
    padding: refDimension('pd.system.spacing.xl'),
    text: refColor('pd.system.color.fg.subtle')
  },
  virtual: {
    height: refDimension('pd.global.size.16')
  }
} as const
