import { foundationRefs } from '../system/index.ts'

const { refColorMap, refDimension } = foundationRefs

export const checkboxTokens = {
  size: refDimension('pd.system.size.icon.md'),
  'icon-size': refDimension('pd.system.size.icon.xs'),
  radius: refDimension('pd.system.radius.2xs'),
  bg: refColorMap({
    $root: 'pd.system.color.bg.subtle.$root',
    selected: 'pd.system.color.bg.primary.solid.$root',
    disabled: 'pd.system.color.bg.disabled'
  }),
  border: refColorMap({
    $root: 'pd.system.color.border.strong',
    hover: 'pd.system.color.border.primary.strong',
    focus: 'pd.system.color.border.focus.$root',
    selected: 'pd.system.color.bg.primary.solid.$root',
    disabled: 'pd.system.color.border.disabled'
  }),
  icon: refColorMap({
    $root: 'pd.system.color.fg.on-solid',
    disabled: 'pd.system.color.fg.disabled'
  })
} as const
