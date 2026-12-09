import { buildTokenScale, createNumberToken } from '../builders/index.ts'

export const globalOpacity = buildTokenScale(
  {
    '00': 0,
    '05': 0.05,
    '08': 0.08,
    '12': 0.12,
    '16': 0.16,
    '20': 0.2,
    '24': 0.24,
    '28': 0.28,
    '32': 0.32,
    '48': 0.48,
    '64': 0.64,
    '80': 0.8,
    '100': 1
  },
  createNumberToken
)
