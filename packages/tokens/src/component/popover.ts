import { foundationRefs } from '../system/index.ts'

const { refColor, refColorMap, refDimension, refNumber, refShadow } = foundationRefs

export const popoverTokens = {
  surface: {
    'min-width': refDimension('pd.global.size.14'),
    padding: refDimension('pd.system.spacing.xs'),
    radius: refDimension('pd.system.radius.md'),
    bg: refColor('pd.system.color.surface.elevated'),
    text: refColor('pd.system.color.fg.$root'),
    border: refColor('pd.system.color.border.$root'),
    shadow: refShadow('pd.system.elevation.lg'),
    'z-index': refNumber('pd.system.elevation.z.popover')
  },
  listbox: {
    'max-height': refDimension('pd.global.size.15'),
    padding: refDimension('pd.system.spacing.2xs'),
    gap: refDimension('pd.system.spacing.3xs')
  },
  item: {
    height: refDimension('pd.system.size.control.sm'),
    'padding-x': refDimension('pd.system.spacing.sm'),
    gap: refDimension('pd.system.spacing.md'),
    radius: refDimension('pd.system.radius.xs'),
    text: refColorMap({
      $root: 'pd.system.color.fg.$root',
      disabled: 'pd.system.color.fg.disabled',
      danger: 'pd.system.color.on-danger.subtle'
    }),
    bg: refColorMap({
      hover: 'pd.system.color.surface.layer-2.hover',
      focus: 'pd.system.color.surface.layer-2.hover',
      selected: 'pd.system.color.surface.layer-2.hover',
      'danger-hover': 'pd.system.color.danger.subtle'
    }),
    icon: refColorMap({
      selected: 'pd.system.color.primary.text.$root'
    })
  },
  separator: {
    height: refDimension('pd.global.border.width.01'),
    'margin-y': refDimension('pd.system.spacing.2xs'),
    border: refColor('pd.system.color.border.subtle')
  }
} as const
