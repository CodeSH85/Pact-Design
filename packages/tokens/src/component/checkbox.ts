import { foundationRefs } from '../system/index.ts'

const { refColorMap, refDimension } = foundationRefs

export const checkboxTokens = {
  size: refDimension('pd.system.size.icon.md'),
  'icon-size': refDimension('pd.system.size.icon.xs'),
  radius: refDimension('pd.system.radius.2xs'),
  bg: refColorMap({
    $root: 'pd.system.color.surface.layer-1.$root',
    selected: 'pd.system.color.primary.$root',
    disabled: 'pd.system.color.surface.disabled'
  }),
  border: refColorMap({
    $root: 'pd.system.color.border.strong',
    hover: 'pd.system.color.primary.border.strong',
    focus: 'pd.system.color.border.focus.$root',
    selected: 'pd.system.color.primary.$root',
    disabled: 'pd.system.color.border.subtle'
  }),
  icon: refColorMap({
    $root: 'pd.system.color.on-primary.$root',
    disabled: 'pd.system.color.fg.disabled'
  })
} as const
