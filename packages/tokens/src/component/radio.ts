import { foundationRefs } from '../system/index.ts'

const { refColorMap, refDimension } = foundationRefs

export const radioTokens = {
  size: refDimension('pd.system.size.icon.md'),
  radius: refDimension('pd.system.radius.full'),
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
  dot: {
    size: refDimension('pd.global.size.02'),
    bg: refColorMap({
      $root: 'pd.system.color.fg.on-solid',
      disabled: 'pd.system.color.fg.disabled'
    })
  }
} as const
