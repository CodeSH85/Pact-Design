import { buildTokenScale, createCubicBezierToken, createMsToken } from '../builders/index.ts'

export const globalMotion = {
  duration: buildTokenScale({ '00': 0, '01': 50, '02': 100, '03': 150, '04': 200 }, createMsToken),
  easing: {
    linear: createCubicBezierToken(0, 0, 1, 1),
    standard: createCubicBezierToken(0.2, 0, 0, 1),
    enter: createCubicBezierToken(0, 0, 0.15, 1),
    exit: createCubicBezierToken(0.3, 0, 1, 1)
  }
} as const
