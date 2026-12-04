import { refMap } from '../factory.ts'
import type { GlobalRefPath } from '../global/index.ts'

const dimMap = <K extends string>(entries: Record<K, GlobalRefPath<'dimension'>>) =>
  refMap('dimension', entries)

export const systemLayout = {
  breakpoint: dimMap({
    sm: 'pd.global.layout.breakpoint.01',
    md: 'pd.global.layout.breakpoint.02',
    lg: 'pd.global.layout.breakpoint.03',
    xl: 'pd.global.layout.breakpoint.04',
    '2xl': 'pd.global.layout.breakpoint.05'
  }),
  container: dimMap({
    xs: 'pd.global.layout.container.01',
    sm: 'pd.global.layout.container.02',
    md: 'pd.global.layout.container.03',
    lg: 'pd.global.layout.container.04',
    xl: 'pd.global.layout.container.05',
    '2xl': 'pd.global.layout.container.06',
    '3xl': 'pd.global.layout.container.07'
  })
} as const
