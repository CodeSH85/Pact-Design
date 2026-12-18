import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { clsx } from 'clsx'
import { renderIcon, type IconSlot } from '../../icons/index.ts'
import { dataAttrs } from '../../internal/index.ts'
import {
  resolveDisabled,
  type DisableableProps,
  type PactColor
} from '../../utils/index.ts'
import { Button } from '../Button/index.ts'

export type ChipColor = PactColor
export type ChipSize = 'xs' | 'sm' | 'md'
export type ChipRadius = 'none' | '2xs' | 'xs' | 'sm' | 'full'

export interface ChipIcons {
  close?: IconSlot
}

export interface ChipProps
  extends Omit<HTMLAttributes<HTMLSpanElement>, 'color'>,
  DisableableProps {
  color?: ChipColor
  size?: ChipSize
  radius?: ChipRadius
  icon?: ReactNode
  dot?: boolean
  closable?: boolean
  onClose?: () => void
  closeLabel?: string
  icons?: ChipIcons
  children?: ReactNode
}

export const Chip = forwardRef<HTMLSpanElement, ChipProps>(function Chip(
  {
    color = 'neutral',
    size = 'sm',
    radius = '2xs',
    icon,
    dot = false,
    closable,
    onClose,
    closeLabel = 'Remove',
    icons,
    disabled,
    isDisabled,
    className,
    children,
    ...props
  },
  ref
) {
  const resolvedDisabled = resolveDisabled({ disabled, isDisabled })
  const isClosable = closable ?? Boolean(onClose)

  return (
    <span
      ref={ref}
      {...dataAttrs({
        color,
        size,
        radius,
        closable: isClosable,
        disabled: Boolean(resolvedDisabled)
      })}
      aria-disabled={resolvedDisabled || undefined}
      className={clsx('pd-chip', className)}
      {...props}
    >
      {dot && <span className="pd-chip-dot" aria-hidden="true" />}
      {icon !== undefined && icon !== null && icon !== false && (
        <span className="pd-chip-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      {children !== undefined && children !== null && children !== false && (
        <span className="pd-chip-label">{children}</span>
      )}
      {isClosable && (
        <Button
          variant="ghost"
          color="neutral"
          size="xs"
          radius={radius === 'full' ? 'full' : '2xs'}
          icon
          disabled={resolvedDisabled}
          aria-label={closeLabel}
          className="pd-chip-close"
          onClick={onClose}
        >
          {renderIcon(icons?.close, 'close', 'pd-chip-close-icon')}
        </Button>
      )}
    </span>
  )
})

export default Chip
