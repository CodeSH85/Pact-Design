import {
  forwardRef,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type MouseEvent,
  type ReactNode,
  type Ref
} from 'react'
import { clsx } from 'clsx'
import {
  getButtonProps,
  getLinkButtonProps,
  type ButtonColor,
  type ButtonRadius,
  type ButtonSize,
  type ButtonVariant
} from '@pact-design/core/button'

export type { ButtonColor, ButtonRadius, ButtonSize, ButtonVariant }

interface ButtonBaseProps {
  variant?: ButtonVariant
  color?: ButtonColor
  size?: ButtonSize
  radius?: ButtonRadius
  icon?: boolean
  disabled?: boolean
  children?: ReactNode
}

export interface ButtonActionProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'color' | 'children'>,
  ButtonBaseProps {
  href?: undefined
}

export interface ButtonLinkProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'color' | 'children'>,
  ButtonBaseProps {
  href: string
}

export type ButtonProps = ButtonActionProps | ButtonLinkProps

export const Button = forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(
  function Button(props, ref) {
    const {
      variant = 'solid',
      color = 'neutral',
      size = 'md',
      radius = 'sm',
      icon = false,
      disabled = false
    } = props

    if (props.href !== undefined) {
      const {
        variant: _variant,
        color: _color,
        size: _size,
        radius: _radius,
        icon: _icon,
        disabled: _disabled,
        href,
        className,
        onClick,
        children,
        ...linkProps
      } = props

      const coreProps = getLinkButtonProps({
        variant,
        color,
        size,
        radius,
        icon,
        disabled,
        href
      })

      const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
        if (disabled) {
          event.preventDefault()
          event.stopPropagation()
          return
        }
        onClick?.(event)
      }

      return (
        <a
          ref={ref as Ref<HTMLAnchorElement>}
          {...coreProps}
          className={clsx('pd-reset', 'pd-button', className)}
          onClick={handleClick}
          {...linkProps}
        >
          {children}
        </a>
      )
    }

    const {
      variant: _variant,
      color: _color,
      size: _size,
      radius: _radius,
      icon: _icon,
      disabled: _disabled,
      href: _href,
      type = 'button',
      className,
      children,
      ...buttonProps
    } = props

    const coreProps = getButtonProps({
      variant,
      color,
      size,
      radius,
      icon,
      disabled,
      type
    })

    return (
      <button
        ref={ref as Ref<HTMLButtonElement>}
        {...coreProps}
        className={clsx('pd-reset', 'pd-button', className)}
        {...buttonProps}
      >
        {children}
      </button>
    )
  }
)

export default Button
