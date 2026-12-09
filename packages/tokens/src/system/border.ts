import { globalRefs } from '../global/index.ts'

export const systemBorder = {
  width: globalRefs.refDimensionMap({
    none: 'pd.global.border.width.00',
    sm: 'pd.global.border.width.01',
    md: 'pd.global.border.width.02',
    lg: 'pd.global.border.width.03'
  }),
  focus: {
    width: globalRefs.refDimension('pd.global.border.width.02'),
    style: globalRefs.refStrokeStyle('pd.global.border.style.solid'),
    offset: globalRefs.refDimensionMap({
      $root: 'pd.global.border.offset.02',
      flush: 'pd.global.border.offset.00',
      inset: 'pd.global.border.offset.inset-02'
    })
  }
} as const
