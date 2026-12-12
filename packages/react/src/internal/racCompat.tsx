import { Children, forwardRef, isValidElement, type DOMAttributes, type ReactElement, type ReactNode } from 'react'
import { clsx } from 'clsx'
import {
  Button as AriaButton,
  ButtonContext,
  Checkbox as AriaCheckbox,
  Dialog as AriaDialog,
  FieldError as AriaFieldError,
  Focusable as AriaFocusable,
  Group as AriaGroup,
  Input as AriaInput,
  Label as AriaLabel,
  OverlayArrow as AriaOverlayArrow,
  Popover as AriaPopover,
  Pressable as AriaPressable,
  SearchField as AriaSearchField,
  Text as AriaText,
  type ButtonProps as AriaButtonProps,
  type CheckboxProps as AriaCheckboxProps,
  type DialogProps as AriaDialogProps,
  type FieldErrorProps as AriaFieldErrorProps,
  type GroupProps as AriaGroupProps,
  type InputProps as AriaInputProps,
  type LabelProps as AriaLabelProps,
  type PopoverProps as AriaPopoverProps,
  type SearchFieldProps as AriaSearchFieldProps,
  type TextProps as AriaTextProps
} from 'react-aria-components'
import { dataAttrs } from '@pact-design/core/kernel'
import {
  type ButtonColor,
  type ButtonRadius,
  type ButtonSize,
  type ButtonVariant
} from '@pact-design/core/button'
import { type FieldSize } from '@pact-design/core/field'
import { renderIcon, type IconSlot } from '../icons/index.ts'
import {
  resolveClearable,
  resolveDisableableProps,
  resolveDisabled,
  type ClearableProp,
  type DisableableProps,
  type FieldSharedProps,
  type ResolvedClearable
} from '../utils/index.ts'
import { pdClass } from './style.ts'

// Temporary compatibility bridge for unmigrated Wave 2-5 React Aria containers
// that bind child controls via React Aria context slots (deleted after Wave 5).

export interface RacSlotButtonProps
  extends Omit<AriaButtonProps, 'children'>,
  DisableableProps {
  variant?: ButtonVariant
  color?: ButtonColor
  size?: ButtonSize
  radius?: ButtonRadius
  icon?: boolean
  children?: ReactNode | AriaButtonProps['children']
}

export function RacSlotButton({
  variant = 'solid',
  color = 'neutral',
  size = 'md',
  radius = 'sm',
  icon = false,
  disabled,
  isDisabled,
  className,
  children,
  ...props
}: RacSlotButtonProps) {
  const resolvedDisabled = resolveDisabled({ disabled, isDisabled })
  const attrs = dataAttrs({ variant, color, size, radius, icon })

  return (
    <AriaButton
      {...(resolvedDisabled !== undefined ? { isDisabled: resolvedDisabled } : {})}
      {...attrs}
      className={pdClass(className, 'pd-reset', 'pd-button')}
      {...props}
    >
      {children}
    </AriaButton>
  )
}

export interface RacFieldButtonProps
  extends Omit<RacSlotButtonProps, 'variant' | 'color' | 'size' | 'radius' | 'icon'> {
  variant?: ButtonVariant
  color?: ButtonColor
  size?: ButtonSize
  radius?: ButtonRadius
  icon?: boolean
}

export function RacFieldButton({
  variant = 'ghost',
  color = 'neutral',
  size = 'xs',
  radius = '2xs',
  icon = true,
  className,
  children,
  ...props
}: RacFieldButtonProps) {
  return (
    <RacSlotButton
      variant={variant}
      color={color}
      size={size}
      radius={radius}
      icon={icon}
      className={pdClass(className, 'pd-field-button')}
      {...props}
    >
      {children}
    </RacSlotButton>
  )
}

export function RacLabel({ className, children, ...props }: AriaLabelProps & { className?: string; children?: ReactNode }) {
  return (
    <AriaLabel className={clsx('pd-field-label', className)} {...props}>
      {children}
    </AriaLabel>
  )
}

export function RacFieldDescription({ className, children, ...props }: AriaTextProps & { className?: string; children?: ReactNode }) {
  return (
    <AriaText slot="description" className={clsx('pd-field-description', className)} {...props}>
      {children}
    </AriaText>
  )
}

export function RacFieldError({ className, children, ...props }: Omit<AriaFieldErrorProps, 'children'> & { children?: ReactNode | AriaFieldErrorProps['children'] }) {
  return (
    <AriaFieldError className={pdClass(className, 'pd-field-error')} {...props}>
      {children}
    </AriaFieldError>
  )
}

export interface RacFieldGroupProps extends AriaGroupProps, DisableableProps {
  size?: FieldSize
}

export function RacFieldGroup({ size = 'md', className, children, ...props }: RacFieldGroupProps) {
  const ariaProps = resolveDisableableProps(props)
  return (
    <AriaGroup
      {...dataAttrs({ size })}
      className={pdClass(className, 'pd-field-group')}
      {...ariaProps}
    >
      {children}
    </AriaGroup>
  )
}

export interface RacInputProps extends AriaInputProps, DisableableProps {}

export const RacInput = forwardRef<HTMLInputElement, RacInputProps>(function RacInput(
  { disabled, isDisabled, className, ...props },
  ref
) {
  return (
    <AriaInput
      ref={ref}
      disabled={resolveDisabled({ disabled, isDisabled })}
      className={pdClass(className, 'pd-reset', 'pd-field-input')}
      {...props}
    />
  )
})

export interface RacFieldChromeProps extends FieldSharedProps {
  children: ReactNode
  afterError?: ReactNode
}

export function RacFieldChrome({
  label,
  description,
  errorMessage,
  children,
  afterError
}: RacFieldChromeProps) {
  return (
    <>
      {label && <RacLabel>{label}</RacLabel>}
      {children}
      {description && <RacFieldDescription>{description}</RacFieldDescription>}
      <RacFieldError>{errorMessage}</RacFieldError>
      {afterError}
    </>
  )
}

export interface RacFieldClearButtonProps {
  clearable: ResolvedClearable
  fallbackIcon?: IconSlot
  className?: string
  isolated?: boolean
  onPress?: () => void
}

export function RacFieldClearButton({
  clearable,
  fallbackIcon,
  className,
  isolated = true,
  onPress
}: RacFieldClearButtonProps) {
  const button = (
    <RacFieldButton
      slot={isolated ? null : undefined}
      className={clsx('pd-field-clear', className)}
      aria-label={clearable.label}
      onPress={onPress}
    >
      {renderIcon(clearable.icon ?? fallbackIcon, 'clear', 'pd-field-icon')}
    </RacFieldButton>
  )

  return isolated ? (
    <ButtonContext.Provider value={null}>
      {button}
    </ButtonContext.Provider>
  ) : button
}

export interface RacSearchFieldProps
  extends Omit<AriaSearchFieldProps, 'children'>,
  FieldSharedProps,
  DisableableProps {
  size?: FieldSize
  placeholder?: string
  clearable?: ClearableProp
  icons?: { search?: IconSlot; clear?: IconSlot }
}

export function wrapRacTriggerChildren(
  children: ReactNode,
  mode: 'pressable' | 'focusable'
): ReactNode {
  const nodes = Children.toArray(children)
  if (nodes.length === 0) return children
  const [first, ...rest] = nodes
  if (!isValidElement(first)) return children
  const Wrapper = mode === 'pressable' ? AriaPressable : AriaFocusable
  const triggerElement = first as ReactElement<DOMAttributes<HTMLElement>, string>
  return [
    <Wrapper key="__rac-trigger">{triggerElement}</Wrapper>,
    ...rest
  ]
}

export function RacSelectionCheckbox({ className, ...props }: AriaCheckboxProps) {
  return (
    <AriaCheckbox
      {...props}
      className={pdClass(className, 'pd-selection-control', 'pd-checkbox')}
    >
      {({ isSelected, isIndeterminate }) => (
        <span className="pd-checkbox-box">
          {isIndeterminate
            ? renderIcon(undefined, 'indeterminate', 'pd-checkbox-icon')
            : isSelected
              ? renderIcon(undefined, 'check', 'pd-checkbox-icon')
              : null}
        </span>
      )}
    </AriaCheckbox>
  )
}

export interface RacPopoverContentProps extends Omit<AriaPopoverProps, 'children'> {
  showArrow?: boolean
  children?: ReactNode | AriaPopoverProps['children']
}

export function RacPopoverContent({
  offset = 6,
  showArrow = false,
  className,
  children,
  ...props
}: RacPopoverContentProps) {
  return (
    <AriaPopover
      offset={offset}
      className={pdClass(className, 'pd-popover')}
      {...props}
    >
      {(renderProps) => (
        <>
          {showArrow && (
            <AriaOverlayArrow className="pd-popover-arrow">
              <svg width={12} height={12} viewBox="0 0 12 12">
                <path d="M0 0 L6 6 L12 0" />
              </svg>
            </AriaOverlayArrow>
          )}
          {typeof children === 'function' ? children(renderProps) : children}
        </>
      )}
    </AriaPopover>
  )
}

export function RacDialog({ className, children, ...props }: AriaDialogProps) {
  return (
    <AriaDialog className={clsx('pd-dialog', className)} {...props}>
      {children}
    </AriaDialog>
  )
}

export function RacSearchField({
  label,
  description,
  errorMessage,
  placeholder = 'Search...',
  size = 'md',
  clearable,
  icons,
  onClear,
  className,
  ...props
}: RacSearchFieldProps) {
  const ariaProps = resolveDisableableProps(props)
  const resolvedClearable = resolveClearable(clearable, true)

  const handleClear = () => {
    onClear?.()
    resolvedClearable.onClear?.()
  }

  return (
    <AriaSearchField
      className={pdClass(className, 'pd-field', 'pd-search-field')}
      onClear={handleClear}
      {...ariaProps}
    >
      <RacFieldChrome label={label} description={description} errorMessage={errorMessage}>
        <RacFieldGroup
          size={size}
          className={clsx(resolvedClearable.enabled && 'pd-field-group-compact-end')}
        >
          {renderIcon(icons?.search, 'search', 'pd-search-field-icon')}
          <RacInput placeholder={placeholder} />
          {resolvedClearable.enabled && (
            <RacFieldClearButton
              clearable={resolvedClearable}
              fallbackIcon={icons?.clear}
              className="pd-search-field-clear"
              isolated={false}
            />
          )}
        </RacFieldGroup>
      </RacFieldChrome>
    </AriaSearchField>
  )
}
