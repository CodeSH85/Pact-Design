import { foundationRefs } from '../system/index.ts'

const { refColor, refColorMap, refDimension, refDimensionMap, refShadow } = foundationRefs

export const tabTokens = {
  list: {
    underline: {
      gap: refDimension('pd.system.spacing.md'),
      border: refColor('pd.system.color.border.subtle')
    },
    segmented: {
      padding: refDimension('pd.system.spacing.3xs'),
      gap: refDimension('pd.system.spacing.2xs'),
      radius: refDimension('pd.system.radius.sm'),
      bg: refColor('pd.system.color.surface.layer-2.$root'),
      border: refColor('pd.system.color.border.subtle')
    },
    pill: {
      gap: refDimension('pd.system.spacing.xs')
    }
  },
  trigger: {
    height: refDimensionMap({
      sm: 'pd.system.size.control.sm',
      md: 'pd.system.size.control.md',
      lg: 'pd.system.size.control.lg'
    }),
    'padding-x': refDimensionMap({
      sm: 'pd.system.spacing.sm',
      md: 'pd.system.spacing.md',
      lg: 'pd.system.spacing.lg'
    }),
    gap: refDimensionMap({
      sm: 'pd.system.spacing.xs',
      md: 'pd.system.spacing.xs',
      lg: 'pd.system.spacing.sm'
    }),
    text: refColorMap({
      $root: 'pd.system.color.fg.subtle',
      hover: 'pd.system.color.fg.$root',
      selected: 'pd.system.color.fg.$root',
      disabled: 'pd.system.color.fg.disabled'
    }),
    border: refColorMap({
      selected: 'pd.system.color.primary.border.strong',
      focus: 'pd.system.color.border.focus.$root'
    }),
    segmented: {
      bg: refColorMap({
        selected: 'pd.system.color.surface.layer-1.$root'
      }),
      shadow: {
        selected: refShadow('pd.system.elevation.sm')
      }
    },
    pill: {
      bg: refColorMap({
        hover: 'pd.system.color.surface.hover',
        selected: 'pd.system.color.primary.$root'
      }),
      text: refColorMap({
        selected: 'pd.system.color.on-primary.$root'
      })
    }
  },
  panel: {
    'padding-top': refDimension('pd.system.spacing.md'),
    text: refColor('pd.system.color.fg.$root')
  }
} as const
