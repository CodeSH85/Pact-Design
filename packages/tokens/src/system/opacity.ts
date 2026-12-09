import { createThemedToken } from '../builders/index.ts'
import { globalRefs, type GlobalOpacityKey, type GlobalRefPath } from '../global/index.ts'

function createOpacityRef(key: GlobalOpacityKey) {
  return globalRefs.refNumber(`pd.global.opacity.${key}` as GlobalRefPath<'number'>)
}

export const systemOpacity = {
  ...globalRefs.refNumberMap({
    disabled: 'pd.global.opacity.48',
    hover: 'pd.global.opacity.08',
    focus: 'pd.global.opacity.12',
    pressed: 'pd.global.opacity.16'
  }),
  halo: createThemedToken(createOpacityRef('20'), createOpacityRef('28')),
  scrim: createThemedToken(createOpacityRef('48'), createOpacityRef('64'))
} as const
