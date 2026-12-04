import { px, rem, scale } from '../factory.ts'

export const globalLayout = {
  breakpoint: scale(
    {
      '01': 640,
      '02': 768,
      '03': 1024,
      '04': 1280,
      '05': 1536
    },
    px
  ),
  container: scale(
    {
      '01': 20,
      '02': 24,
      '03': 28,
      '04': 32,
      '05': 36,
      '06': 42,
      '07': 48
    },
    rem
  )
} as const
