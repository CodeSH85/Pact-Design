import { colorMap, colorRef, dim, dimMap, zIndexRef } from './helpers.ts'

export const tableTokens = {
  container: {
    radius: dim('pd.system.radius.sm'),
    bg: colorRef('pd.system.color.surface.layer-1.$root'),
    border: colorRef('pd.system.color.border.$root')
  },
  header: {
    height: dimMap({
      sm: 'pd.system.size.lg',
      md: 'pd.system.size.xl',
      lg: 'pd.system.size.2xl'
    }),
    'padding-y': dimMap({
      sm: 'pd.system.spacing.2xs',
      md: 'pd.system.spacing.xs',
      lg: 'pd.system.spacing.sm'
    }),
    gap: dim('pd.system.spacing.2xs'),
    bg: colorMap({
      $root: 'pd.system.color.surface.layer-2.$root',
      hover: 'pd.system.color.surface.layer-2.hover'
    }),
    text: colorMap({
      $root: 'pd.system.color.fg.subtle',
      hover: 'pd.system.color.fg.$root',
      active: 'pd.system.color.fg.$root'
    }),
    border: colorRef('pd.system.color.border.$root'),
    icon: colorMap({
      $root: 'pd.system.color.fg.disabled',
      hover: 'pd.system.color.fg.subtle',
      active: 'pd.system.color.primary.text.$root'
    }),
    'z-index': zIndexRef('pd.system.elevation.z.docked')
  },
  row: {
    height: dimMap({
      sm: 'pd.system.size.lg',
      md: 'pd.system.size.2xl',
      lg: 'pd.system.size.3xl'
    }),
    bg: colorMap({
      $root: 'pd.system.color.surface.layer-1.$root',
      hover: 'pd.system.color.surface.layer-1.hover',
      selected: 'pd.system.color.surface.layer-1.selected.$root',
      'selected-hover': 'pd.system.color.surface.layer-1.selected.hover'
    }),
    striped: {
      bg: colorMap({
        $root: 'pd.system.color.surface.layer-2.$root',
        hover: 'pd.system.color.surface.layer-2.hover',
        selected: 'pd.system.color.surface.layer-2.selected.$root',
        'selected-hover': 'pd.system.color.surface.layer-2.selected.hover'
      })
    },
    text: colorMap({
      $root: 'pd.system.color.fg.$root',
      disabled: 'pd.system.color.fg.disabled'
    }),
    border: colorRef('pd.system.color.border.subtle')
  },
  cell: {
    'padding-x': dimMap({
      sm: 'pd.system.spacing.xs',
      md: 'pd.system.spacing.sm',
      lg: 'pd.system.spacing.md'
    }),
    'padding-y': dimMap({
      sm: 'pd.system.spacing.2xs',
      md: 'pd.system.spacing.xs',
      lg: 'pd.system.spacing.sm'
    }),
    border: colorRef('pd.system.color.border.subtle')
  },
  selection: {
    width: dim('pd.system.size.2xl'),
    'padding-x': dim('pd.system.spacing.xs')
  },
  resizer: {
    width: dim('pd.system.size.2xs'),
    bg: colorMap({
      hover: 'pd.system.color.border.strong',
      active: 'pd.system.color.border.focus.$root'
    }),
    'z-index': zIndexRef('pd.system.elevation.z.docked')
  },
  footer: {
    bg: colorRef('pd.system.color.surface.layer-2.$root'),
    border: colorRef('pd.system.color.border.$root')
  },
  empty: {
    padding: dim('pd.system.spacing.xl'),
    text: colorRef('pd.system.color.fg.subtle')
  },
  virtual: {
    height: dim('pd.global.size.16')
  }
} as const
