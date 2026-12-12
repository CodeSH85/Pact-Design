import {
  createContext,
  forwardRef,
  useContext,
  type ChangeEvent,
  type FormEvent,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type LabelHTMLAttributes,
  type ReactNode
} from 'react'
import { clsx } from 'clsx'
import {
  getFieldDescriptionProps,
  getFieldErrorProps,
  getFieldGroupProps,
  getFieldInputProps,
  getFieldLabelProps,
  type FieldIds,
  type FieldSize
} from '@pact-design/core/field'
import {
  Button,
  type ButtonActionProps,
  type ButtonColor,
  type ButtonRadius,
  type ButtonSize,
  type ButtonVariant
} from '../Button/index.ts'

export type { FieldSize }

export interface FieldContextValue {
  ids?: FieldIds
  hasDescription?: boolean
  hasError?: boolean
  errorMessages?: readonly string[]
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  invalid?: boolean
  name?: string
  type?: string
  value?: string
  onInputChange?: (event: ChangeEvent<HTMLInputElement>) => void
  onInputInvalid?: (event: FormEvent<HTMLInputElement>) => void
  onInputKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void
}

export const FieldContext = createContext<FieldContextValue>({})

export interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  children?: ReactNode
}

export function Label({ className, id, htmlFor, children, ...props }: LabelProps) {
  const ctx = useContext(FieldContext)
  const coreProps = ctx.ids ? getFieldLabelProps({ ids: ctx.ids }) : undefined

  return (
    <label
      id={id ?? coreProps?.id}
      htmlFor={htmlFor ?? coreProps?.htmlFor}
      className={clsx('pd-field-label', className)}
      {...props}
    >
      {children}
    </label>
  )
}

export interface FieldDescriptionProps extends HTMLAttributes<HTMLSpanElement> {
  children?: ReactNode
}

export function FieldDescription({ className, id, children, ...props }: FieldDescriptionProps) {
  const ctx = useContext(FieldContext)
  const coreProps = ctx.ids ? getFieldDescriptionProps({ ids: ctx.ids }) : undefined

  return (
    <span
      id={id ?? coreProps?.id}
      className={clsx('pd-field-description', className)}
      {...props}
    >
      {children}
    </span>
  )
}

export interface FieldErrorProps extends HTMLAttributes<HTMLSpanElement> {
  children?: ReactNode
}

export function FieldError({ className, id, children, ...props }: FieldErrorProps) {
  const ctx = useContext(FieldContext)
  const resolvedContent = children ?? (ctx.errorMessages && ctx.errorMessages.length > 0 ? ctx.errorMessages.join(' ') : null)

  if (!ctx.invalid && resolvedContent === null) {
    return null
  }

  if (resolvedContent === null || resolvedContent === undefined || resolvedContent === false) {
    return null
  }

  const coreProps = ctx.ids ? getFieldErrorProps({ ids: ctx.ids }) : undefined

  return (
    <span
      id={id ?? coreProps?.id}
      role={coreProps?.role ?? 'alert'}
      className={clsx('pd-field-error', className)}
      {...props}
    >
      {resolvedContent}
    </span>
  )
}

export interface FieldGroupProps extends HTMLAttributes<HTMLDivElement> {
  size?: FieldSize
  disabled?: boolean
  invalid?: boolean
  children?: ReactNode
}

export function FieldGroup({
  size = 'md',
  disabled,
  invalid,
  className,
  children,
  ...props
}: FieldGroupProps) {
  const ctx = useContext(FieldContext)
  const coreProps = getFieldGroupProps({
    size,
    disabled: disabled ?? ctx.disabled,
    invalid: invalid ?? ctx.invalid
  })

  return (
    <div
      {...coreProps}
      className={clsx('pd-field-group', className)}
      {...props}
    >
      {children}
    </div>
  )
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    id,
    name,
    type,
    value,
    disabled,
    readOnly,
    required,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    className,
    onChange,
    onInvalid,
    onKeyDown,
    ...props
  },
  ref
) {
  const ctx = useContext(FieldContext)
  const coreProps = ctx.ids
    ? getFieldInputProps({
      ids: ctx.ids,
      hasDescription: ctx.hasDescription,
      hasError: ctx.hasError,
      externalDescribedBy: ariaDescribedBy,
      disabled: disabled ?? ctx.disabled,
      readOnly: readOnly ?? ctx.readOnly,
      required: required ?? ctx.required,
      invalid: ariaInvalid !== undefined ? ariaInvalid === true || ariaInvalid === 'true' : ctx.invalid
    })
    : {
      id,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      disabled,
      readOnly,
      required
    }

  const resolvedValue = value !== undefined ? value : ctx.value

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    ctx.onInputChange?.(event)
    onChange?.(event)
  }

  const handleInvalid = (event: FormEvent<HTMLInputElement>) => {
    ctx.onInputInvalid?.(event)
    onInvalid?.(event)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    ctx.onInputKeyDown?.(event)
    onKeyDown?.(event)
  }

  return (
    <input
      ref={ref}
      {...coreProps}
      id={id ?? coreProps.id}
      name={name ?? ctx.name}
      type={type ?? ctx.type}
      {...(resolvedValue !== undefined ? { value: resolvedValue } : {})}
      className={clsx('pd-reset', 'pd-field-input', className)}
      onChange={ctx.onInputChange || onChange ? handleChange : undefined}
      onInvalid={ctx.onInputInvalid || onInvalid ? handleInvalid : undefined}
      onKeyDown={ctx.onInputKeyDown || onKeyDown ? handleKeyDown : undefined}
      {...props}
    />
  )
})

export interface FieldButtonProps
  extends Omit<ButtonActionProps, 'variant' | 'color' | 'size' | 'radius' | 'icon'> {
  variant?: ButtonVariant
  color?: ButtonColor
  size?: ButtonSize
  radius?: ButtonRadius
  icon?: boolean
}

export function FieldButton({
  variant = 'ghost',
  color = 'neutral',
  size = 'xs',
  radius = '2xs',
  icon = true,
  className,
  children,
  ...props
}: FieldButtonProps) {
  return (
    <Button
      variant={variant}
      color={color}
      size={size}
      radius={radius}
      icon={icon}
      className={clsx('pd-field-button', className)}
      {...props}
    >
      {children}
    </Button>
  )
}
