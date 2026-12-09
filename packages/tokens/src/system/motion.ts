import { globalRefs } from '../global/index.ts'

export const systemMotion = {
  duration: globalRefs.refDurationMap({
    instant: 'pd.global.motion.duration.00',
    fast: 'pd.global.motion.duration.01',
    normal: 'pd.global.motion.duration.02',
    slow: 'pd.global.motion.duration.03',
    slower: 'pd.global.motion.duration.04'
  }),
  easing: globalRefs.refCubicBezierMap({
    $root: 'pd.global.motion.easing.standard',
    enter: 'pd.global.motion.easing.enter',
    exit: 'pd.global.motion.easing.exit',
    linear: 'pd.global.motion.easing.linear'
  })
} as const
