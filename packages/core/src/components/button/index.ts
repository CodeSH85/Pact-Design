import { dataAttrs } from '../../kernel/dom.ts'
import { type PactColor, type PactVariant } from '../../utils/clearable.ts'

export type ButtonVariant = PactVariant | 'link'
export type ButtonColor = PactColor
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'
export type ButtonRadius = 'none' | '2xs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'full'

export interface ButtonStyleOptions {
  variant?: ButtonVariant
  color?: ButtonColor
  size?: ButtonSize
  radius?: ButtonRadius
  icon?: boolean
  disabled?: boolean
}

export interface ButtonCoreOptions extends ButtonStyleOptions {
  type?: 'button' | 'submit' | 'reset'
}

export interface LinkButtonCoreOptions extends ButtonStyleOptions {
  href: string
}

export function getButtonDataAttrs(options: ButtonStyleOptions = {}): Record<string, string | undefined> {
  return dataAttrs({
    variant: options.variant ?? 'solid',
    color: options.color ?? 'neutral',
    size: options.size ?? 'md',
    radius: options.radius ?? 'sm',
    icon: options.icon ?? false
  })
}

export function getButtonProps(options: ButtonCoreOptions = {}) {
  return {
    type: options.type ?? ('button' as const),
    disabled: options.disabled ? true : undefined,
    ...getButtonDataAttrs(options)
  }
}

export function getLinkButtonProps(options: LinkButtonCoreOptions) {
  const isDisabled = Boolean(options.disabled)

  return {
    href: isDisabled ? undefined : options.href,
    role: isDisabled ? ('link' as const) : undefined,
    'aria-disabled': isDisabled ? ('true' as const) : undefined,
    tabIndex: isDisabled ? -1 : undefined,
    ...getButtonDataAttrs(options)
  }
}
