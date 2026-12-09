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
      unchecked: 'pd.system.color.surface.control.$root',
      checked: 'pd.system.color.primary.vivid',
      disabled: 'pd.system.color.surface.disabled'
    }),
    border: refColorMap({
      unchecked: 'pd.system.color.border.$root',
      checked: 'pd.system.color.primary.vivid',
      focus: 'pd.system.color.border.focus.$root',
      disabled: 'pd.system.color.border.subtle'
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
    bg: refColor('pd.system.color.on-primary.$root'),
    shadow: refShadow('pd.system.elevation.xs')
  }
} as const
