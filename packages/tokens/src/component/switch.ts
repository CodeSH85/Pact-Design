import { foundationRefs } from '../system/index.ts'

const { refColor, refColorMap, refDimension, refDimensionMap, refShadow } = foundationRefs

export const switchTokens = {
  track: {
    width: refDimensionMap({
      sm: 'pd.global.size.07',
      md: 'pd.global.size.09'
    }),
    height: refDimensionMap({
      sm: 'pd.global.size.04',
      md: 'pd.global.size.05'
    }),
    padding: refDimension('pd.system.spacing.2xs'),
    radius: refDimension('pd.system.radius.full'),
    bg: refColorMap({
      unchecked: 'pd.system.color.bg.strong',
      checked: 'pd.system.color.bg.primary.solid.hover',
      disabled: 'pd.system.color.bg.disabled'
    }),
    border: refColorMap({
      unchecked: 'pd.system.color.border.$root',
      checked: 'pd.system.color.bg.primary.solid.hover',
      focus: 'pd.system.color.border.focus.$root',
      disabled: 'pd.system.color.border.disabled'
    })
  },
  thumb: {
    size: refDimensionMap({
      sm: 'pd.global.size.03',
      md: 'pd.global.size.04'
    }),
    translate: refDimensionMap({
      sm: 'pd.global.size.03',
      md: 'pd.global.size.04'
    }),
    radius: refDimension('pd.system.radius.full'),
    bg: refColor('pd.system.color.fg.on-solid'),
    shadow: refShadow('pd.system.elevation.xs')
  }
} as const
