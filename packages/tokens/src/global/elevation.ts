import { buildTokenScale, createNumberToken, createRemToken } from '../builders/index.ts'

export const globalElevation = {
  offset: buildTokenScale({ '00': 0, '01': 0.0625, '02': 0.125, '03': 0.25, '04': 0.5, '05': 1 }, createRemToken),
  blur: buildTokenScale({ '00': 0, '01': 0.125, '02': 0.25, '03': 0.5, '04': 1, '05': 1.5, '06': 2 }, createRemToken),
  spread: buildTokenScale(
    {
      'inset-03': -0.25,
      'inset-02': -0.125,
      'inset-01': -0.0625,
      '00': 0,
      '01': 0.0625,
      '02': 0.125,
      '03': 0.1875
    },
    createRemToken
  ),
  'z-index': buildTokenScale(
    { '00': 0, '01': 10, '02': 100, '03': 200, '04': 300, '05': 400, '06': 500, '07': 600 },
    createNumberToken
  )
} as const
