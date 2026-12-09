import { createThemedToken } from '../builders/index.ts'
import { globalRefs, type GlobalOpacityKey, type GlobalRefPath } from '../global/index.ts'

function createOpacityRef(key: GlobalOpacityKey) {
  return globalRefs.refNumber(`pd.global.opacity.${key}` as GlobalRefPath<'number'>)
}

export const systemOpacity = {
  ...globalRefs.refNumberMap({
    disabled: 'pd.global.opacity.60',
    muted: 'pd.global.opacity.72',
    subtle: 'pd.global.opacity.90'
  }),
  halo: createThemedToken(createOpacityRef('20'), createOpacityRef('28'))
} as const
