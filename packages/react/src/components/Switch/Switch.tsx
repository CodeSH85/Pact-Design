import {
  forwardRef,
  useRef,
  type ChangeEvent,
  type InputHTMLAttributes,
  type ReactNode
} from 'react'
import { clsx } from 'clsx'
import {
  createSwitchCore,
  getSwitchInputProps,
  getSwitchPartAttrs,
  type SwitchCore,
  type SwitchSize
} from '@pact-design/core/switch'
import { HIDDEN_CONTROL_INPUT_STYLE, useCoreStore } from '../../internal/index.ts'

export type { SwitchSize }

export interface SwitchProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size' | 'onChange' | 'children'> {
  checked?: boolean
  defaultChecked?: boolean
  onCheckedChange?: (checked: boolean) => void
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  size?: SwitchSize
  label?: ReactNode
  description?: ReactNode
  className?: string
  children?: ReactNode
}

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch(
  {
    checked,
    defaultChecked = false,
    onCheckedChange,
    disabled = false,
    readOnly = false,
    required = false,
    name,
    value,
    size = 'md',
    label,
    description,
    className,
    children,
    ...inputProps
  },
  ref
) {
  const coreRef = useRef<SwitchCore | null>(null)
  if (!coreRef.current) {
    coreRef.current = createSwitchCore(defaultChecked)
  }
  const coreState = useCoreStore(coreRef.current.store)
  const isControlled = checked !== undefined
  const resolvedChecked = isControlled ? checked : coreState.checked

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (disabled || readOnly) return
    const next = event.target.checked
    if (!isControlled) {
      coreRef.current?.setChecked(next)
    }
    onCheckedChange?.(next)
  }

  const coreInputProps = getSwitchInputProps({
    checked: resolvedChecked,
    disabled,
    readOnly,
    required,
    name,
    value: value !== undefined ? String(value) : undefined
  })
  const sizeAttrs = getSwitchPartAttrs(size)

  const resolvedLabel = label ?? children

  return (
    <label className={clsx('pd-selection-control', 'pd-switch', className)}>
      <input
        ref={ref}
        {...coreInputProps}
        style={HIDDEN_CONTROL_INPUT_STYLE}
        onChange={handleChange}
        {...inputProps}
      />
      <span className="pd-switch-track" {...sizeAttrs} aria-hidden="true">
        <span className="pd-switch-thumb" {...sizeAttrs} />
      </span>

      {(resolvedLabel || description) && (
        <span className="pd-selection-control-content">
          {resolvedLabel && (
            <span className="pd-selection-control-label">
              {resolvedLabel}
            </span>
          )}
          {description && (
            <span className="pd-selection-control-description">
              {description}
            </span>
          )}
        </span>
      )}
    </label>
  )
})

export default Switch
