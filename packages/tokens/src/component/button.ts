import { buildControlGeometry } from '../builders/presets.ts'

export const buttonTokens = {
  ...buildControlGeometry()
} as const
