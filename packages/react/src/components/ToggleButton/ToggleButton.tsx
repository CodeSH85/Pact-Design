import {
  createContext,
  forwardRef,
  useContext,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode
} from 'react'
import { clsx } from 'clsx'
import { getDirection, getNextRovingIndex } from '@pact-design/core/kernel'
import {
  createToggleButtonCore,
  createToggleButtonGroupCore,
  getToggleButtonGroupProps,
  getToggleButtonProps,
  toggleButtonGroupValue,
  type ToggleButtonColor,
  type ToggleButtonCore,
  type ToggleButtonGroupCore,
  type ToggleButtonOrientation,
  type ToggleButtonRadius,
  type ToggleButtonSize,
  type ToggleButtonVariant
} from '@pact-design/core/toggle-button'
import { type SelectionMode } from '@pact-design/core/utils'
import { useCoreStore } from '../../internal/index.ts'

export type {
  ToggleButtonColor,
  ToggleButtonOrientation,
  ToggleButtonRadius,
  ToggleButtonSize,
  ToggleButtonVariant
}

interface ToggleButtonGroupContextValue {
  isPressed?: (id: string) => boolean
  toggleItem?: (id: string) => void
  disabled?: boolean
}

const ToggleButtonGroupContext = createContext<ToggleButtonGroupContextValue>({})

export interface ToggleButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'color' | 'children'> {
  id?: string
  pressed?: boolean
  defaultPressed?: boolean
  onPressedChange?: (pressed: boolean) => void
  disabled?: boolean
  variant?: ToggleButtonVariant
  color?: ToggleButtonColor
  size?: ToggleButtonSize
  radius?: ToggleButtonRadius
  icon?: boolean
  children?: ReactNode
}

export const ToggleButton = forwardRef<HTMLButtonElement, ToggleButtonProps>(
  function ToggleButton(
    {
      id,
      pressed,
      defaultPressed = false,
      onPressedChange,
      disabled,
      variant = 'outline',
      color = 'neutral',
      size = 'md',
      radius,
      icon = false,
      className,
      onClick,
      children,
      ...props
    },
    ref
  ) {
    const generatedId = useId()
    const itemId = id ?? generatedId
    const group = useContext(ToggleButtonGroupContext)

    const coreRef = useRef<ToggleButtonCore | null>(null)
    if (!coreRef.current) {
      coreRef.current = createToggleButtonCore(defaultPressed)
    }
    const coreState = useCoreStore(coreRef.current.store)

    const isInGroup = Boolean(group.isPressed && group.toggleItem)
    const isControlled = pressed !== undefined
    const resolvedPressed = isControlled
      ? pressed
      : isInGroup
        ? group.isPressed!(itemId)
        : coreState.pressed
    const resolvedDisabled = Boolean(disabled ?? group.disabled)

    const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
      if (resolvedDisabled) return
      onClick?.(event)
      if (event.defaultPrevented) return
      const next = !resolvedPressed
      if (isInGroup && !isControlled) {
        group.toggleItem!(itemId)
      } else if (!isControlled) {
        coreRef.current?.setPressed(next)
      }
      onPressedChange?.(next)
    }

    const coreProps = getToggleButtonProps({
      pressed: resolvedPressed,
      disabled: resolvedDisabled,
      variant,
      color,
      size,
      radius,
      icon
    })

    return (
      <button
        ref={ref}
        id={id}
        {...coreProps}
        className={clsx('pd-reset', 'pd-toggle-button', className)}
        onClick={handleClick}
        {...props}
      >
        {children}
      </button>
    )
  }
)

export interface ToggleButtonGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> {
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
  selectionMode?: SelectionMode
  disallowEmptySelection?: boolean
  orientation?: ToggleButtonOrientation
  disabled?: boolean
  children?: ReactNode
}

export function ToggleButtonGroup({
  value,
  defaultValue = [],
  onValueChange,
  selectionMode = 'single',
  disallowEmptySelection = false,
  orientation = 'horizontal',
  disabled = false,
  className,
  onKeyDown,
  children,
  ...props
}: ToggleButtonGroupProps) {
  const groupRef = useRef<HTMLDivElement>(null)
  const coreRef = useRef<ToggleButtonGroupCore | null>(null)
  if (!coreRef.current) {
    coreRef.current = createToggleButtonGroupCore(defaultValue)
  }
  const coreState = useCoreStore(coreRef.current.store)
  const isControlled = value !== undefined
  const selectedKeys = isControlled ? value : coreState.value

  const isPressed = (itemId: string) => selectedKeys.includes(itemId)
  const toggleItem = (itemId: string) => {
    if (disabled) return
    const next = isControlled
      ? toggleButtonGroupValue(selectedKeys, itemId, { selectionMode, disallowEmptySelection })
      : coreRef.current!.toggleItem(itemId, { selectionMode, disallowEmptySelection })
    onValueChange?.(next)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || !groupRef.current) return

    const buttons = Array.from(
      groupRef.current.querySelectorAll<HTMLButtonElement>('.pd-toggle-button')
    )
    const currentIndex = buttons.findIndex((btn) => btn === document.activeElement)
    if (currentIndex === -1) return

    const nextIndex = getNextRovingIndex({
      currentIndex,
      count: buttons.length,
      key: event.key,
      orientation,
      dir: getDirection(groupRef.current),
      loop: true,
      isDisabled: (idx) => buttons[idx].disabled
    })

    if (nextIndex !== null) {
      event.preventDefault()
      buttons[nextIndex].focus()
    }
  }

  return (
    <ToggleButtonGroupContext.Provider value={{ isPressed, toggleItem, disabled }}>
      <div
        ref={groupRef}
        {...getToggleButtonGroupProps({ orientation, disabled })}
        className={clsx('pd-toggle-button-group', className)}
        onKeyDown={handleKeyDown}
        {...props}
      >
        {children}
      </div>
    </ToggleButtonGroupContext.Provider>
  )
}

export default ToggleButton
