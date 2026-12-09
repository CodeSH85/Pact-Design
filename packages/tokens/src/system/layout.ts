import { globalRefs } from '../global/index.ts'

export const systemLayout = {
  breakpoint: globalRefs.refDimensionMap({
    sm: 'pd.global.layout.breakpoint.01',
    md: 'pd.global.layout.breakpoint.02',
    lg: 'pd.global.layout.breakpoint.03',
    xl: 'pd.global.layout.breakpoint.04',
    '2xl': 'pd.global.layout.breakpoint.05'
  }),
  container: globalRefs.refDimensionMap({
    xs: 'pd.global.layout.container.01',
    sm: 'pd.global.layout.container.02',
    md: 'pd.global.layout.container.03',
    lg: 'pd.global.layout.container.04',
    xl: 'pd.global.layout.container.05',
    '2xl': 'pd.global.layout.container.06',
    '3xl': 'pd.global.layout.container.07'
  })
} as const
