import { buildTokenScale, createPxToken, createRemToken } from '../builders/index.ts'

export const globalLayout = {
  breakpoint: buildTokenScale(
    {
      '01': 640,
      '02': 768,
      '03': 1024,
      '04': 1280,
      '05': 1536
    },
    createPxToken
  ),
  container: buildTokenScale(
    {
      '01': 20,
      '02': 24,
      '03': 28,
      '04': 32,
      '05': 36,
      '06': 42,
      '07': 48
    },
    createRemToken
  )
} as const
