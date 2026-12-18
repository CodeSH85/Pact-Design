import {
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode
} from 'react'
import { clsx } from 'clsx'
import {
  createComboBoxIds,
  getComboBoxInputProps,
  type ComboBoxMenuTrigger,
  type ComboBoxSelectionMode
} from '@pact-design/core/combobox'
import {
  createStringFilter,
  findFirstEnabledIndex,
  findLastEnabledIndex,
  findNextEnabledIndex,
  toggleCollectionSelection
} from '@pact-design/core/kernel'
import { renderIcon, type IconSlot } from '../../icons/index.ts'
import {
  dataAttrs,
  extractCollectionItems,
  FieldClearButton,
  resolveCollectionNodes
} from '../../internal/index.ts'
import { usePactConfig } from '../../provider/index.ts'
import { resolveClearable, type ClearableProp } from '../../utils/index.ts'
import { useFormFieldValidation } from '../Form/index.ts'
import {
  FieldButton,
  FieldGroup,
  type FieldSize,
  type InputProps
} from '../Field/index.ts'
import {
  buildListBoxOptionId,
  ListBox,
  ListBoxItem,
  ListBoxSection,
  type ListBoxItemProps,
  type ListBoxProps
} from '../ListBox/index.ts'
import { PopoverContent, type PopoverContentProps } from '../Popover/index.ts'

export type { ComboBoxMenuTrigger, ComboBoxSelectionMode }

export interface ComboBoxIcons {
  chevron?: IconSlot
  clear?: IconSlot
  removeTag?: IconSlot
}

export type ComboBoxItemProps = ListBoxItemProps

export function ComboBoxItem(props: ComboBoxItemProps) {
  return <ListBoxItem {...props} />
}
ComboBoxItem.__pactCollectionItem = true

export const ComboBoxSection = ListBoxSection

export interface ComboBoxValueProps extends HTMLAttributes<HTMLSpanElement> {
  children?: ReactNode
}

export function ComboBoxValue({ className, children, ...props }: ComboBoxValueProps) {
  return <span className={className} {...props}>{children}</span>
}

export type ComboBoxPopoverProps = PopoverContentProps

export function ComboBoxPopover({ className, sameWidth = true, children, ...props }: ComboBoxPopoverProps) {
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

export function ComboBoxListBox<T extends object>({ children, ...props }: ListBoxProps<T>) {
  return <ListBox {...props}>{children}</ListBox>
}

type ComboBoxValueType<M extends ComboBoxSelectionMode> = M extends 'multiple' ? string[] : string | null

function toKeyArray(val: string | string[] | null | undefined): string[] {
  if (val == null) return []
  return Array.isArray(val) ? val : [val]
}

export interface ComboBoxProps<
  T extends object = object,
  M extends ComboBoxSelectionMode = 'single'
> extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'children'> {
  label?: ReactNode
  description?: ReactNode
  errorMessage?: ReactNode
  name?: string
  placeholder?: string
  size?: FieldSize
  selectionMode?: M
  value?: ComboBoxValueType<M>
  defaultValue?: ComboBoxValueType<M>
  onValueChange?: (value: ComboBoxValueType<M>) => void
  inputValue?: string
  defaultInputValue?: string
  onInputValueChange?: (value: string) => void
  menuTrigger?: ComboBoxMenuTrigger
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  invalid?: boolean
  clearable?: ClearableProp
  onClear?: () => void
  icons?: ComboBoxIcons
  inputProps?: InputProps
  popoverProps?: Omit<ComboBoxPopoverProps, 'open' | 'onOpenChange' | 'triggerRef'>
  listBoxProps?: Omit<ListBoxProps<T>, 'items' | 'children' | 'value' | 'onValueChange'>
  items?: Iterable<T>
  children: ReactNode | ((item: T) => ReactNode)
}

export function ComboBox<
  T extends object = object,
  M extends ComboBoxSelectionMode = 'single'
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
  inputValue,
  defaultInputValue,
  onInputValueChange,
  menuTrigger = 'focus',
  disabled = false,
  readOnly = false,
  required = false,
  invalid,
  clearable,
  onClear,
  icons,
  inputProps,
  popoverProps,
  listBoxProps,
  className,
  children,
  items,
  ...props
}: ComboBoxProps<T, M>) {
  const { messages } = usePactConfig()
  const { isInvalid, resolvedErrorMessage, clearFieldError } = useFormFieldValidation(name, invalid, errorMessage)
  const baseId = useId()
  const ids = useMemo(() => createComboBoxIds(baseId), [baseId])
  const groupRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const isMultiple = selectionMode === 'multiple'

  const renderedChildren = resolveCollectionNodes(items, children)
  const allItems = useMemo(() => extractCollectionItems(renderedChildren), [renderedChildren])

  const [uncontrolledKeys, setUncontrolledKeys] = useState<string[]>(() => toKeyArray(defaultValue))
  const isValueControlled = value !== undefined
  const selectedKeys = isValueControlled ? toKeyArray(value) : uncontrolledKeys

  const initialText = defaultInputValue
    ?? (!isMultiple && selectedKeys[0]
      ? allItems.find((item) => item.id === selectedKeys[0])?.textValue ?? ''
      : '')

  const [uncontrolledInput, setUncontrolledInput] = useState(initialText)
  const isInputControlled = inputValue !== undefined
  const currentInput = isInputControlled ? inputValue : uncontrolledInput

  const [isOpen, setIsOpen] = useState(false)
  const [activeKey, setActiveKey] = useState<string | null>(null)
  const [isFiltering, setIsFiltering] = useState(false)

  const filter = useMemo(() => createStringFilter({ sensitivity: 'base' }), [])
  const filterMatch = useMemo(() => {
    if (!isFiltering || currentInput.trim().length === 0) return undefined
    return (text: string) => filter.contains(text, currentInput)
  }, [isFiltering, currentInput, filter])

  const visibleItems = useMemo(
    () => (filterMatch ? allItems.filter((item) => filterMatch(item.textValue)) : allItems),
    [allItems, filterMatch]
  )

  const selectedItems = useMemo(
    () => allItems.filter((item) => selectedKeys.includes(item.id)),
    [allItems, selectedKeys]
  )

  const setInput = (nextText: string) => {
    if (!isInputControlled) setUncontrolledInput(nextText)
    onInputValueChange?.(nextText)
  }

  const commitKeys = (nextKeys: string[]) => {
    if (!isValueControlled) setUncontrolledKeys(nextKeys)
    clearFieldError()
    const payload = (isMultiple ? nextKeys : (nextKeys[0] ?? null)) as ComboBoxValueType<M>
    onValueChange?.(payload)
  }

  const selectItem = (itemId: string) => {
    if (disabled || readOnly) return
    const nextKeys = toggleCollectionSelection({
      current: selectedKeys,
      id: itemId,
      selectionMode
    })
    commitKeys(nextKeys)

    if (isMultiple) {
      setInput('')
      setIsFiltering(false)
      inputRef.current?.focus()
    } else {
      const matched = allItems.find((i) => i.id === nextKeys[0])
      setInput(matched ? matched.textValue : '')
      setIsFiltering(false)
      setIsOpen(false)
    }
  }

  const resolvedClearable = resolveClearable(clearable, false)
  const hasValue = selectedKeys.length > 0 || currentInput.length > 0
  const showClear = resolvedClearable.enabled && !disabled && !readOnly && hasValue
  const hasError = Boolean(resolvedErrorMessage)

  const handleGroupClick = (event: MouseEvent<HTMLDivElement>) => {
    if (disabled || readOnly) return
    const target = event.target as HTMLElement | null
    if (target?.closest('button')) return
    inputRef.current?.focus()
    if (!isOpen && menuTrigger !== 'manual') {
      setIsFiltering(false)
      setIsOpen(true)
    }
  }

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextText = event.target.value
    setInput(nextText)
    setIsFiltering(true)
    if (!isOpen && !disabled && !readOnly) {
      setIsOpen(true)
    }
    const nextVisible = nextText.trim()
      ? allItems.filter((i) => filter.contains(i.textValue, nextText))
      : allItems
    const firstEnabled = findFirstEnabledIndex(nextVisible)
    setActiveKey(firstEnabled >= 0 ? nextVisible[firstEnabled].id : null)
    inputProps?.onChange?.(event)
  }

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    inputProps?.onKeyDown?.(event)
    if (event.defaultPrevented || disabled || readOnly || event.nativeEvent.isComposing) return

    const currentIdx = activeKey !== null
      ? visibleItems.findIndex((i) => i.id === activeKey)
      : -1

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (!isOpen) {
        setIsOpen(true)
        const first = findFirstEnabledIndex(visibleItems)
        setActiveKey(first >= 0 ? visibleItems[first].id : null)
      } else {
        const nextIdx = findNextEnabledIndex(visibleItems, currentIdx, 1)
        if (nextIdx >= 0) setActiveKey(visibleItems[nextIdx].id)
      }
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (!isOpen) {
        setIsOpen(true)
        const last = findLastEnabledIndex(visibleItems)
        setActiveKey(last >= 0 ? visibleItems[last].id : null)
      } else {
        const nextIdx = findNextEnabledIndex(visibleItems, currentIdx, -1)
        if (nextIdx >= 0) setActiveKey(visibleItems[nextIdx].id)
      }
      return
    }
    if (event.key === 'Enter' && isOpen && activeKey !== null) {
      const activeItem = visibleItems.find((i) => i.id === activeKey)
      if (activeItem && !activeItem.disabled) {
        event.preventDefault()
        selectItem(activeItem.id)
      }
      return
    }
    if (event.key === 'Escape' && isOpen) {
      event.preventDefault()
      setIsOpen(false)
      return
    }
    if (event.key === 'Backspace' && isMultiple && currentInput === '' && selectedKeys.length > 0) {
      commitKeys(selectedKeys.slice(0, -1))
    }
  }

  const handleClear = () => {
    commitKeys([])
    setInput('')
    setIsFiltering(false)
    onClear?.()
    resolvedClearable.onClear?.()
    inputRef.current?.focus()
  }

  const activeDescendantId = isOpen && activeKey !== null
    ? buildListBoxOptionId(ids.listboxId, activeKey)
    : undefined

  const coreInputProps = getComboBoxInputProps({
    ids,
    open: isOpen,
    activeDescendantId,
    disabled,
    readOnly,
    required,
    invalid: isInvalid,
    hasDescription: Boolean(description),
    hasError,
    externalDescribedBy: inputProps?.['aria-describedby']
  })

  return (
    <div
      className={clsx('pd-field', className)}
      aria-disabled={disabled ? 'true' : undefined}
      {...dataAttrs({ invalid: isInvalid ? true : undefined })}
      {...props}
    >
      {label && (
        <label id={ids.labelId} htmlFor={ids.inputId} className="pd-field-label">
          {label}
        </label>
      )}

      {name && (
        <input
          type="hidden"
          name={name}
          value={isMultiple ? selectedKeys.join(',') : (selectedKeys[0] ?? '')}
        />
      )}

      <div ref={groupRef}>
        <FieldGroup
          size={size}
          disabled={disabled}
          invalid={isInvalid}
          className={clsx(
            'pd-field-group-compact-end',
            isMultiple && 'pd-field-group-multiline'
          )}
          onClick={handleGroupClick}
        >
          {isMultiple ? (
            <div className="pd-combobox-tags">
              {selectedItems.map((item) => (
                <span key={item.id} className="pd-combobox-tag">
                  <span className="pd-combobox-tag-label">{item.textValue}</span>
                  {!disabled && !readOnly && (
                    <FieldButton
                      className="pd-combobox-tag-remove"
                      aria-label={messages.removeItem(item.textValue)}
                      onClick={() => {
                        commitKeys(selectedKeys.filter((k) => k !== item.id))
                        inputRef.current?.focus()
                      }}
                    >
                      {renderIcon(icons?.removeTag ?? icons?.clear, 'clear', 'pd-combobox-tag-remove-icon')}
                    </FieldButton>
                  )}
                </span>
              ))}
              <input
                ref={inputRef}
                {...inputProps}
                {...coreInputProps}
                value={currentInput}
                placeholder={selectedItems.length === 0 ? placeholder : undefined}
                className={clsx('pd-reset', 'pd-field-input', inputProps?.className)}
                onChange={handleInputChange}
                onKeyDown={handleInputKeyDown}
                onFocus={(event) => {
                  inputProps?.onFocus?.(event)
                  if (menuTrigger === 'focus' && !disabled && !readOnly) {
                    setIsFiltering(false)
                    setIsOpen(true)
                  }
                }}
              />
            </div>
          ) : (
            <input
              ref={inputRef}
              {...inputProps}
              {...coreInputProps}
              value={currentInput}
              placeholder={placeholder}
              className={clsx('pd-reset', 'pd-field-input', inputProps?.className)}
              onChange={handleInputChange}
              onKeyDown={handleInputKeyDown}
              onFocus={(event) => {
                inputProps?.onFocus?.(event)
                if (menuTrigger === 'focus' && !disabled && !readOnly) {
                  setIsFiltering(false)
                  setIsOpen(true)
                }
              }}
            />
          )}

          <span className="pd-field-actions">
            {showClear && (
              <FieldClearButton
                clearable={resolvedClearable}
                fallbackIcon={icons?.clear}
                onClick={handleClear}
              />
            )}
            <FieldButton
              disabled={disabled || readOnly}
              aria-label={messages.toggleOptions}
              tabIndex={-1}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                if (disabled || readOnly) return
                setIsFiltering(false)
                setIsOpen((prev) => !prev)
                inputRef.current?.focus()
              }}
            >
              {renderIcon(icons?.chevron, 'chevronDown', 'pd-field-icon')}
            </FieldButton>
          </span>
        </FieldGroup>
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

      <ComboBoxPopover
        open={isOpen}
        onOpenChange={setIsOpen}
        triggerRef={groupRef}
        {...popoverProps}
      >
        <ListBox
          id={ids.listboxId}
          selectionMode={selectionMode}
          value={selectedKeys}
          activeKey={activeKey}
          onActiveKeyChange={setActiveKey}
          virtualFocus
          filterMatch={filterMatch}
          onValueChange={(nextKeys) => {
            const changedId = nextKeys.find((k) => !selectedKeys.includes(k))
              ?? selectedKeys.find((k) => !nextKeys.includes(k))
            if (changedId) {
              selectItem(changedId)
            }
          }}
          aria-labelledby={label ? ids.labelId : undefined}
          {...listBoxProps}
        >
          {renderedChildren}
        </ListBox>
      </ComboBoxPopover>
    </div>
  )
}

export default ComboBox
