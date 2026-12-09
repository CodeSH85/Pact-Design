import { buildTokenScale, createPxToken, createStrokeStyleToken } from '../builders/index.ts'

export const globalBorder = {
  width: buildTokenScale(
    {
      '00': 0,
      '01': 1,
      '02': 2,
      '03': 3,
      '04': 4,
      '05': 5,
      '06': 6
    },
    createPxToken
  ),
  style: {
    solid: createStrokeStyleToken('solid'),
    dashed: createStrokeStyleToken('dashed'),
    inset: createStrokeStyleToken('inset'),
    outset: createStrokeStyleToken('outset')
  },
  offset: buildTokenScale(
    {
      'inset-02': -2,
      'inset-01': -1,
      '00': 0,
      '01': 1,
      '02': 2
    },
    createPxToken
  )
} as const
