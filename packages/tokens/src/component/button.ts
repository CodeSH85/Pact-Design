import { colorMap, colorRef, controlGeometry } from './helpers.ts'

type ButtonSemanticColor = 'primary' | 'secondary' | 'info' | 'success' | 'warning' | 'danger'

function semanticButtonColor(color: ButtonSemanticColor) {
  return {
    solid: colorMap({
      bg: `pd.system.color.${color}.$root`,
      'bg-hover': `pd.system.color.${color}.strong`,
      'bg-active': `pd.system.color.${color}.stronger`,
      text: `pd.system.color.on-${color}.$root`,
      border: 'transparent'
    }),
    subtle: colorMap({
      bg: `pd.system.color.${color}.subtle`,
      'bg-hover': `pd.system.color.${color}.muted`,
      'bg-active': `pd.system.color.${color}.soft`,
      text: `pd.system.color.on-${color}.subtle`,
      border: `pd.system.color.${color}.border.$root`
    }),
    text: colorMap({
      $root: `pd.system.color.${color}.text.$root`,
      hover: `pd.system.color.${color}.text.strong`,
      active: `pd.system.color.${color}.text.stronger`
    }),
    border: colorMap({
      $root: `pd.system.color.${color}.border.$root`,
      strong: `pd.system.color.${color}.border.strong`
    })
  }
}

export const buttonTokens = {
  ...controlGeometry(),
  color: {
    neutral: {
      solid: colorMap({
        bg: 'pd.system.color.neutral.$root',
        'bg-hover': 'pd.system.color.neutral.strong',
        'bg-active': 'pd.system.color.neutral.stronger',
        text: 'pd.system.color.on-neutral.$root',
        border: 'transparent'
      }),
      subtle: colorMap({
        bg: 'pd.system.color.surface.layer-1.$root',
        'bg-hover': 'pd.system.color.surface.layer-1.hover',
        'bg-active': 'pd.system.color.surface.layer-1.active',
        'bg-selected': 'pd.system.color.surface.layer-1.selected.$root',
        text: 'pd.system.color.fg.$root',
        border: 'pd.system.color.border.$root'
      }),
      ghost: colorMap({
        'bg-hover': 'pd.system.color.surface.layer-2.hover',
        'bg-active': 'pd.system.color.surface.layer-2.active',
        'bg-selected': 'pd.system.color.surface.layer-1.selected.$root'
      }),
      text: colorMap({
        $root: 'pd.system.color.fg.$root',
        hover: 'pd.system.color.fg.$root',
        active: 'pd.system.color.fg.$root'
      }),
      border: colorMap({
        $root: 'pd.system.color.border.$root',
        strong: 'pd.system.color.border.strong'
      })
    },
    primary: semanticButtonColor('primary'),
    secondary: semanticButtonColor('secondary'),
    info: semanticButtonColor('info'),
    success: semanticButtonColor('success'),
    warning: semanticButtonColor('warning'),
    danger: semanticButtonColor('danger')
  },
  focus: colorMap({
    $root: 'pd.system.color.border.focus.$root',
    danger: 'pd.system.color.border.focus.danger'
  }),
  disabled: {
    bg: colorRef('pd.system.color.surface.disabled'),
    text: colorRef('pd.system.color.fg.disabled'),
    border: colorRef('transparent')
  }
} as const
