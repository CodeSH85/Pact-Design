export type ControlSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'
export type SelectionMode = 'single' | 'multiple'
export type PactColor = 'neutral' | 'primary' | 'secondary' | 'info' | 'success' | 'warning' | 'danger'
export type PactVariant = 'solid' | 'subtle' | 'outline' | 'ghost'

export interface ClearableOptions<TIcon = unknown> {
  icon?: TIcon
  label?: string
  onClear?: () => void
}

export type ClearableProp<TIcon = unknown> = boolean | ClearableOptions<TIcon>

export interface ResolvedClearable<TIcon = unknown> {
  enabled: boolean
  icon?: TIcon
  label: string
  onClear?: () => void
}

export function resolveClearable<TIcon = unknown>(
  clearable: ClearableProp<TIcon> | undefined,
  defaultEnabled = false
): ResolvedClearable<TIcon> {
  if (clearable === undefined) {
    return {
      enabled: defaultEnabled,
      label: 'Clear'
    }
  }

  if (typeof clearable === 'boolean') {
    return {
      enabled: clearable,
      label: 'Clear'
    }
  }

  return {
    enabled: true,
    icon: clearable.icon,
    label: clearable.label ?? 'Clear',
    onClear: clearable.onClear
  }
}
