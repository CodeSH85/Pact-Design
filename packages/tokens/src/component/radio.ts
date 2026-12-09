import { foundationRefs } from '../system/index.ts'

const { refColorMap, refDimension } = foundationRefs

export const radioTokens = {
  size: refDimension('pd.system.size.icon.md'),
  radius: refDimension('pd.system.radius.full'),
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
  dot: {
    size: refDimension('pd.global.size.02'),
    bg: refColorMap({
      $root: 'pd.system.color.on-primary.$root',
      disabled: 'pd.system.color.fg.disabled'
    })
  }
} as const
