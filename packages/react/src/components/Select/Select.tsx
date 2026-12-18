import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode
} from 'react'
import { clsx } from 'clsx'
import {
  findFirstEnabledIndex,
  toggleCollectionSelection
} from '@pact-design/core/kernel'
import {
  createSelectIds,
  getSelectTriggerProps,
  getSelectValueProps,
  type SelectSelectionMode
} from '@pact-design/core/select'
import { renderIcon, type IconSlot } from '../../icons/index.ts'
import {
  dataAttrs,
  extractCollectionItems,
  FieldClearButton,
  resolveCollectionNodes,
  type ExtractedCollectionItem
} from '../../internal/index.ts'
import { usePactConfig } from '../../provider/index.ts'
import {
  resolveClearable,
  type ClearableProp
} from '../../utils/index.ts'
import { Button, type ButtonActionProps } from '../Button/index.ts'
import { type FieldSize } from '../Field/index.ts'
import { useFormFieldValidation } from '../Form/index.ts'
import {
  buildListBoxOptionId,
  ListBox,
  ListBoxHeader,
  ListBoxItem,
  ListBoxSection,
  ListBoxSeparator,
  type ListBoxHeaderProps,
  type ListBoxItemProps,
  type ListBoxProps,
  type ListBoxSectionProps
} from '../ListBox/index.ts'
import { PopoverContent, type PopoverContentProps } from '../Popover/index.ts'
import { type SeparatorProps } from '../Separator/index.ts'

export type { SelectSelectionMode }

export interface SelectIcons {
  chevron?: IconSlot
  clear?: IconSlot
}

export interface SelectTriggerProps
  extends Omit<ButtonActionProps, 'variant' | 'size' | 'radius' | 'icon' | 'children'> {
  size?: FieldSize
  children?: ReactNode
}

export function SelectTrigger({
  size = 'md',
  className,
  children,
  ...props
}: SelectTriggerProps) {
  return (
    <Button
      variant="ghost"
      color="neutral"
      size={size}
      className={clsx('pd-field-group', 'pd-field-group-compact-end', 'pd-select-trigger', className)}
      {...props}
    >
      {children}
    </Button>
  )
}

export interface SelectValueProps extends HTMLAttributes<HTMLSpanElement> {
  isPlaceholder?: boolean
  children?: ReactNode
}

export function SelectValue({ isPlaceholder = false, className, children, ...props }: SelectValueProps) {
  return (
    <span
      {...getSelectValueProps({ isPlaceholder })}
      className={clsx('pd-select-value', className)}
      {...props}
    >
      {children}
    </span>
  )
}

export type SelectItemProps = ListBoxItemProps

export function SelectItem(props: SelectItemProps) {
  return <ListBoxItem {...props} />
}
SelectItem.__pactCollectionItem = true

export type SelectPopoverProps = PopoverContentProps

export function SelectPopover({ className, sameWidth = true, children, ...props }: SelectPopoverProps) {
  return (
    <PopoverContent
      sameWidth={sameWidth}
      className={clsx('pd-popover-trigger-width', className)}
      {...props}
    >
      {children}
    </PopoverContent>
  )
}

export function SelectListBox<T extends object = object>({
  children,
  ...props
}: ListBoxProps<T>) {
  return <ListBox {...props}>{children}</ListBox>
}

export function SelectHeader({ children, ...props }: ListBoxHeaderProps) {
  return <ListBoxHeader {...props}>{children}</ListBoxHeader>
}

export function SelectSeparator(props: SeparatorProps) {
  return <ListBoxSeparator {...props} />
}

export function SelectSection({ children, ...props }: ListBoxSectionProps) {
  return <ListBoxSection {...props}>{children}</ListBoxSection>
}

type SelectValueType<M extends SelectSelectionMode> = M extends 'multiple' ? string[] : string | null

export interface SelectProps<
  T extends object = object,
  M extends SelectSelectionMode = 'single'
> extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'children'> {
  label?: ReactNode
  description?: ReactNode
  errorMessage?: ReactNode
  name?: string
  placeholder?: string
  size?: FieldSize
  selectionMode?: M
  value?: SelectValueType<M>
  defaultValue?: SelectValueType<M>
  onValueChange?: (value: SelectValueType<M>) => void
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  disabled?: boolean
  required?: boolean
  invalid?: boolean
  items?: Iterable<T>
  clearable?: ClearableProp
  onClear?: () => void
  icons?: SelectIcons
  renderValue?: (selectedItems: ExtractedCollectionItem[]) => ReactNode
  triggerProps?: SelectTriggerProps
  popoverProps?: Omit<SelectPopoverProps, 'open' | 'onOpenChange' | 'triggerRef'>
  listBoxProps?: Omit<ListBoxProps<T>, 'items' | 'children' | 'value' | 'onValueChange'>
  children: ReactNode | ((item: T) => ReactNode)
}

function toKeyArray(val: string | string[] | null | undefined): string[] {
  if (val == null) return []
  return Array.isArray(val) ? val : [val]
}

export function Select<
  T extends object = object,
  M extends SelectSelectionMode = 'single'
>({
  label,
  description,
  errorMessage,
  name,
  placeholder,
  size = 'md',
  selectionMode = 'single' as M,
  value,
  defaultValue,
  onValueChange,
  open,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  invalid,
  items,
  clearable,
  onClear,
  icons,
  renderValue,
  triggerProps,
  popoverProps,
  listBoxProps,
  className,
  'aria-label': ariaLabel,
  children,
  ...props
}: SelectProps<T, M>) {
  const { messages } = usePactConfig()
  const resolvedPlaceholder = placeholder ?? messages.selectPlaceholder
  const { isInvalid, resolvedErrorMessage, clearFieldError } = useFormFieldValidation(name, invalid, errorMessage)
  const baseId = useId()
  const ids = useMemo(() => createSelectIds(baseId), [baseId])
  const triggerRef = useRef<HTMLButtonElement>(null)
  const popoverBodyRef = useRef<HTMLDivElement>(null)
  const openOriginRef = useRef<'pointer' | 'keyboard'>('pointer')

  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen)
  const isOpenControlled = open !== undefined
  const isOpen = !disabled && (isOpenControlled ? open : uncontrolledOpen)

  const [uncontrolledKeys, setUncontrolledKeys] = useState<string[]>(() => toKeyArray(defaultValue))
  const isValueControlled = value !== undefined
  const selectedKeys = isValueControlled ? toKeyArray(value) : uncontrolledKeys
  const [focusedKey, setFocusedKey] = useState<string | null>(null)

  const renderedChildren = resolveCollectionNodes(items, children)
  const extractedItems = useMemo(() => extractCollectionItems(renderedChildren), [renderedChildren])

  const selectedItems = useMemo(
    () => extractedItems.filter((item) => selectedKeys.includes(item.id)),
    [extractedItems, selectedKeys]
  )

  const setOpenState = (next: boolean) => {
    if (disabled && next) return
    if (!isOpenControlled) setUncontrolledOpen(next)
    onOpenChange?.(next)
  }

  const commitKeys = (nextKeys: string[]) => {
    if (!isValueControlled) setUncontrolledKeys(nextKeys)
    clearFieldError()
    const payload = (selectionMode === 'multiple' ? nextKeys : (nextKeys[0] ?? null)) as SelectValueType<M>
    onValueChange?.(payload)
  }

  const extractedItemsRef = useRef(extractedItems)
  extractedItemsRef.current = extractedItems
  const selectedKeysRef = useRef(selectedKeys)
  selectedKeysRef.current = selectedKeys

  useEffect(() => {
    if (!isOpen) {
      setFocusedKey(null)
      return
    }
    const itemsList = extractedItemsRef.current
    const selected = selectedKeysRef.current
    const openedByKeyboard = openOriginRef.current === 'keyboard'
    const initialKey = openedByKeyboard
      ? (selected[0] ?? itemsList[findFirstEnabledIndex(itemsList)]?.id ?? null)
      : null

    setFocusedKey(initialKey)
    const frameId = requestAnimationFrame(() => {
      if (initialKey) {
        const el = popoverBodyRef.current?.querySelector<HTMLElement>(
          `#${CSS.escape(buildListBoxOptionId(ids.listboxId, initialKey))}`
        )
        el?.focus({ preventScroll: true })
      } else {
        const listEl = popoverBodyRef.current?.querySelector<HTMLElement>('[role="listbox"]')
        listEl?.focus({ preventScroll: true })
      }
    })
    return () => cancelAnimationFrame(frameId)
  }, [isOpen, ids.listboxId])

  const handleSelectOption = (nextKeys: string[]) => {
    commitKeys(nextKeys)
    if (selectionMode === 'single') {
      setOpenState(false)
      triggerRef.current?.focus()
    }
  }

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    triggerProps?.onKeyDown?.(event)
    if (event.defaultPrevented || disabled) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      openOriginRef.current = 'keyboard'
      setOpenState(true)
    }
  }

  const resolvedClearable = resolveClearable(clearable, false)
  const showClear = resolvedClearable.enabled && !disabled && selectedKeys.length > 0
  const hasError = Boolean(resolvedErrorMessage)

  const handleClear = () => {
    commitKeys([])
    onClear?.()
    resolvedClearable.onClear?.()
    triggerRef.current?.focus()
  }

  const displayedValue = selectedItems.length > 0
    ? (renderValue ? renderValue(selectedItems) : selectedItems.map((i) => i.textValue).join(', '))
    : resolvedPlaceholder

  const coreTriggerProps = getSelectTriggerProps({
    ids,
    open: isOpen,
    disabled,
    invalid: isInvalid,
    hasClear: showClear,
    hasLabel: Boolean(label),
    hasDescription: Boolean(description),
    hasError,
    ariaLabel
  })

  return (
    <div
      className={clsx('pd-field', className)}
      aria-disabled={disabled ? 'true' : undefined}
      {...dataAttrs({ invalid: isInvalid ? true : undefined })}
      {...props}
    >
      {label && (
        <label id={ids.labelId} htmlFor={ids.triggerId} className="pd-field-label">
          {label}
        </label>
      )}

      {name && (
        <input
          type="hidden"
          name={name}
          value={selectionMode === 'multiple' ? selectedKeys.join(',') : (selectedKeys[0] ?? '')}
        />
      )}

      <div className="pd-select-control" {...dataAttrs({ size })}>
        <Button
          ref={triggerRef}
          variant="ghost"
          color="neutral"
          size={size}
          {...triggerProps}
          {...coreTriggerProps}
          className={clsx(
            'pd-field-group',
            'pd-field-group-compact-end',
            'pd-select-trigger',
            triggerProps?.className
          )}
          onClick={(event) => {
            triggerProps?.onClick?.(event)
            if (event.defaultPrevented) return
            if (!isOpen) {
              openOriginRef.current = event.detail === 0 ? 'keyboard' : 'pointer'
            }
            setOpenState(!isOpen)
          }}
          onKeyDown={handleTriggerKeyDown}
        >
          <SelectValue id={ids.valueId} isPlaceholder={selectedItems.length === 0}>
            {displayedValue}
          </SelectValue>
          <span className="pd-select-chevron-slot" aria-hidden="true">
            {renderIcon(icons?.chevron, 'chevronDown', 'pd-select-chevron')}
          </span>
        </Button>

        {showClear && (
          <FieldClearButton
            clearable={resolvedClearable}
            fallbackIcon={icons?.clear}
            className="pd-select-clear"
            onClick={handleClear}
          />
        )}
      </div>

      {description && (
        <span id={ids.descriptionId} className="pd-field-description">
          {description}
        </span>
      )}
      {hasError && (
        <span id={ids.errorId} role="alert" className="pd-field-error">
          {resolvedErrorMessage}
        </span>
      )}

      <SelectPopover
        open={isOpen}
        onOpenChange={setOpenState}
        triggerRef={triggerRef}
        {...popoverProps}
      >
        <div ref={popoverBodyRef}>
          <ListBox
            id={ids.listboxId}
            selectionMode={selectionMode}
            value={selectedKeys}
            activeKey={focusedKey}
            onActiveKeyChange={setFocusedKey}
            onValueChange={(nextKeys) => {
              const resolved = selectionMode === 'single'
                ? nextKeys
                : toggleCollectionSelection({
                  current: selectedKeys,
                  id: nextKeys.find((k) => !selectedKeys.includes(k))
                    ?? selectedKeys.find((k) => !nextKeys.includes(k))
                    ?? '',
                  selectionMode
                })
              handleSelectOption(selectionMode === 'single' ? nextKeys : resolved)
            }}
            aria-label={ariaLabel}
            aria-labelledby={!ariaLabel && label ? ids.labelId : undefined}
            {...listBoxProps}
            onMouseLeave={(event) => {
              listBoxProps?.onMouseLeave?.(event)
              const listEl = popoverBodyRef.current?.querySelector<HTMLElement>('[role="listbox"]')
              setFocusedKey(null)
              if (
                listEl &&
                document.activeElement !== listEl &&
                listEl.contains(document.activeElement)
              ) {
                listEl.focus({ preventScroll: true })
              }
            }}
          >
            {renderedChildren}
          </ListBox>
        </div>
      </SelectPopover>
    </div>
  )
}

export default Select
