import {
  createContext,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode
} from 'react'
import { clsx } from 'clsx'
import { createAutocompleteIds } from '@pact-design/core/autocomplete'
import {
  createStringFilter,
  findFirstEnabledIndex,
  findLastEnabledIndex,
  findNextEnabledIndex,
  type CollectionItemEntry,
  type CollectionSelectionMode,
  type StringFilter,
  type StringFilterOptions
} from '@pact-design/core/kernel'
import {
  dataAttrs,
  extractCollectionItems,
  resolveCollectionNodes
} from '../../internal/index.ts'
import { type ClearableProp } from '../../utils/index.ts'
import { type FieldSize } from '../Field/index.ts'
import {
  buildListBoxOptionId,
  ListBox,
  ListBoxItem,
  type ListBoxItemProps,
  type ListBoxProps
} from '../ListBox/index.ts'
import {
  SearchField,
  type SearchFieldIcons,
  type SearchFieldProps
} from '../SearchField/index.ts'

export function useFilter(options?: StringFilterOptions): StringFilter {
  const locale = options?.locale
  const sensitivity = options?.sensitivity
  return useMemo(() => createStringFilter({ locale, sensitivity }), [locale, sensitivity])
}

interface AutocompleteContextValue {
  listboxId: string
  inputValue: string
  setInputValue: (val: string) => void
  activeKey: string | null
  setActiveKey: (key: string | null) => void
  filterMatch?: (textValue: string) => boolean
  registerItems: (items: CollectionItemEntry[]) => void
  handleSearchKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void
  registerActionTrigger: (fn: (id: string) => void) => void
}

const AutocompleteContext = createContext<AutocompleteContextValue | null>(null)

export type AutocompleteItemProps = ListBoxItemProps

export function AutocompleteItem(props: AutocompleteItemProps) {
  return <ListBoxItem {...props} />
}
AutocompleteItem.__pactCollectionItem = true

export type AutocompleteSearchFieldProps = SearchFieldProps

export function AutocompleteSearchField({
  value,
  onValueChange,
  onClear,
  inputProps,
  ...props
}: AutocompleteSearchFieldProps) {
  const ctx = useContext(AutocompleteContext)
  const activeOptionId = ctx?.activeKey
    ? buildListBoxOptionId(ctx.listboxId, ctx.activeKey)
    : undefined

  return (
    <SearchField
      value={value ?? ctx?.inputValue}
      onValueChange={(next) => {
        ctx?.setInputValue(next)
        onValueChange?.(next)
      }}
      onClear={() => {
        ctx?.setInputValue('')
        onClear?.()
      }}
      inputProps={{
        role: 'combobox',
        'aria-autocomplete': 'list',
        'aria-expanded': true,
        'aria-controls': ctx?.listboxId,
        'aria-activedescendant': activeOptionId,
        ...inputProps,
        onKeyDown: (event) => {
          inputProps?.onKeyDown?.(event)
          if (!event.defaultPrevented) {
            ctx?.handleSearchKeyDown(event)
          }
        }
      }}
      {...props}
    />
  )
}

export type AutocompleteListBoxProps<T extends object = object> = ListBoxProps<T>

export function AutocompleteListBox<T extends object = object>({
  id,
  items,
  onAction,
  onValueChange,
  children,
  ...props
}: AutocompleteListBoxProps<T>) {
  const ctx = useContext(AutocompleteContext)
  const rendered = resolveCollectionNodes(items, children)
  const visibleItems = useMemo(() => {
    const all = extractCollectionItems(rendered)
    return ctx?.filterMatch ? all.filter((item) => ctx.filterMatch!(item.textValue)) : all
  }, [rendered, ctx])

  ctx?.registerItems(visibleItems)
  ctx?.registerActionTrigger((itemId) => {
    onAction?.(itemId)
  })

  return (
    <ListBox
      id={id ?? ctx?.listboxId}
      surface="bordered"
      virtualFocus
      activeKey={ctx?.activeKey}
      onActiveKeyChange={ctx?.setActiveKey}
      filterMatch={ctx?.filterMatch}
      onAction={onAction}
      onValueChange={onValueChange}
      {...props}
    >
      {rendered}
    </ListBox>
  )
}

export type AutocompleteIcons = SearchFieldIcons

export interface AutocompleteProps<T extends object = object>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'children'> {
  inputValue?: string
  defaultInputValue?: string
  onInputValueChange?: (value: string) => void
  filter?: (textValue: string, inputValue: string) => boolean
  selectionMode?: CollectionSelectionMode
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
  disallowEmptySelection?: boolean
  onAction?: (id: string) => void
  label?: ReactNode
  description?: ReactNode
  errorMessage?: ReactNode
  placeholder?: string
  size?: FieldSize
  clearable?: ClearableProp
  onClear?: () => void
  icons?: AutocompleteIcons
  disabled?: boolean
  searchFieldProps?: Partial<AutocompleteSearchFieldProps>
  listBoxProps?: Partial<AutocompleteListBoxProps<T>>
  children?: ReactNode
}

export function Autocomplete<T extends object = object>({
  inputValue,
  defaultInputValue = '',
  onInputValueChange,
  filter,
  label,
  description,
  errorMessage,
  placeholder,
  size = 'md',
  clearable,
  onClear,
  icons,
  disabled = false,
  selectionMode,
  value,
  defaultValue,
  onValueChange,
  disallowEmptySelection,
  onAction,
  searchFieldProps,
  listBoxProps,
  className,
  children,
  ...props
}: AutocompleteProps<T>) {
  const baseId = useId()
  const ids = useMemo(() => createAutocompleteIds(baseId), [baseId])
  const { contains } = useFilter({ sensitivity: 'base' })
  const resolvedFilter = filter ?? contains

  const [uncontrolledInput, setUncontrolledInput] = useState(defaultInputValue)
  const isControlled = inputValue !== undefined
  const currentInput = isControlled ? inputValue : uncontrolledInput
  const [activeKey, setActiveKey] = useState<string | null>(null)
  const itemsRef = useRef<CollectionItemEntry[]>([])
  const actionTriggerRef = useRef<((id: string) => void) | null>(null)

  const setInputValue = (next: string) => {
    if (!isControlled) setUncontrolledInput(next)
    onInputValueChange?.(next)
  }

  const filterMatch = useMemo(() => {
    if (!currentInput) return undefined
    return (text: string) => resolvedFilter(text, currentInput)
  }, [currentInput, resolvedFilter])

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (disabled || event.nativeEvent.isComposing) return
    const items = itemsRef.current
    if (items.length === 0) return

    const currentIdx = activeKey !== null
      ? items.findIndex((i) => i.id === activeKey)
      : -1

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      const next = findNextEnabledIndex(items, currentIdx, 1)
      if (next >= 0) setActiveKey(items[next].id)
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      const next = findNextEnabledIndex(items, currentIdx, -1)
      if (next >= 0) setActiveKey(items[next].id)
      return
    }
    if (event.key === 'Home') {
      event.preventDefault()
      const first = findFirstEnabledIndex(items)
      if (first >= 0) setActiveKey(items[first].id)
      return
    }
    if (event.key === 'End') {
      event.preventDefault()
      const last = findLastEnabledIndex(items)
      if (last >= 0) setActiveKey(items[last].id)
      return
    }
    if (event.key === 'Enter' && activeKey !== null) {
      const target = items.find((i) => i.id === activeKey)
      if (target && !target.disabled) {
        event.preventDefault()
        actionTriggerRef.current?.(target.id)
      }
    }
  }

  const mergedListBoxProps: Partial<AutocompleteListBoxProps<T>> = {
    selectionMode,
    value,
    defaultValue,
    onValueChange,
    disallowEmptySelection,
    onAction,
    ...listBoxProps
  }

  return (
    <AutocompleteContext.Provider
      value={{
        listboxId: ids.listboxId,
        inputValue: currentInput,
        setInputValue,
        activeKey,
        setActiveKey,
        filterMatch,
        registerItems: (items) => {
          itemsRef.current = items
        },
        handleSearchKeyDown,
        registerActionTrigger: (fn) => {
          actionTriggerRef.current = fn
        }
      }}
    >
      <div
        className={clsx('pd-field', className)}
        aria-disabled={disabled ? 'true' : undefined}
        {...dataAttrs({})}
        {...props}
      >
        {label || placeholder || searchFieldProps ? (
          <>
            <AutocompleteSearchField
              label={label}
              description={description}
              errorMessage={errorMessage}
              placeholder={placeholder}
              size={size}
              clearable={clearable}
              onClear={onClear}
              icons={icons}
              disabled={disabled}
              {...searchFieldProps}
            />
            <AutocompleteListBox {...mergedListBoxProps}>
              {children}
            </AutocompleteListBox>
          </>
        ) : (
          children
        )}
      </div>
    </AutocompleteContext.Provider>
  )
}

export default Autocomplete
