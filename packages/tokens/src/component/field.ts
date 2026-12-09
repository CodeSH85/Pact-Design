import { buildControlGeometry } from '../builders/presets.ts'
import { foundationRefs } from '../system/index.ts'

const { refColor, refColorMap, refShadowMap } = foundationRefs

export const fieldTokens = {
  ...buildControlGeometry(),
  bg: refColorMap({
    $root: 'pd.system.color.bg.subtle.$root',
    disabled: 'pd.system.color.bg.disabled'
  }),
  border: {
    $root: refColor('pd.system.color.border.$root'),
    hover: refColor('pd.system.color.border.strong'),
    focus: refColor('pd.system.color.border.focus.$root'),
    invalid: refColorMap({
      $root: 'pd.system.color.border.danger.strong',
      hover: 'pd.system.color.fg.danger.strong',
      focus: 'pd.system.color.border.focus.danger'
    }),
    disabled: refColor('pd.system.color.border.disabled')
  },
  shadow: refShadowMap({
    focus: 'pd.system.elevation.focus.$root',
    'invalid-focus': 'pd.system.elevation.focus.danger'
  }),
  text: refColorMap({
    $root: 'pd.system.color.fg.$root',
    placeholder: 'pd.system.color.fg.subtle',
    disabled: 'pd.system.color.fg.disabled',
    muted: 'pd.system.color.fg.subtle'
  }),
  label: {
    text: refColor('pd.system.color.fg.$root')
  },
  description: {
    text: refColor('pd.system.color.fg.subtle')
  },
  error: {
    text: refColor('pd.system.color.fg.danger.$root')
  }
} as const
