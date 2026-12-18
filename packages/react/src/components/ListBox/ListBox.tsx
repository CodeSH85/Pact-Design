import {
  Children,
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode
} from 'react'
import { clsx } from 'clsx'
import {
  createTypeaheadController,
  findFirstEnabledIndex,
  findLastEnabledIndex,
  findNextEnabledIndex,
  toggleCollectionSelection,
  type CollectionSelectionMode
} from '@pact-design/core/kernel'
import {
  createListBoxCore,
  getListBoxOptionProps,
  getListBoxProps,
  type ListBoxCore,
  type ListBoxSurface
} from '@pact-design/core/listbox'
import { createVirtualizerCore, type VirtualizerCore } from '@pact-design/core/virtualizer'
import { renderIcon, type IconSlot } from '../../icons/index.ts'
import {
  extractCollectionItems,
  extractTextFromNode,
  PactVirtualizerContext,
  resolveCollectionNodes,
  useCoreStore,
  useOptionalCoreStore
} from '../../internal/index.ts'
import { Separator, type SeparatorProps } from '../Separator/index.ts'

export type { ListBoxSurface }

export interface ListBoxItemIcons {
  check?: IconSlot
}

export interface ListBoxContextValue {
  baseId: string
  selectionMode: CollectionSelectionMode
  selectedKeys: readonly string[]
  focusedKey: string | null
  virtualFocus: boolean
  disabled: boolean
  filterMatch?: (textValue: string) => boolean
  onSelectOption: (id: string) => void
  onFocusOption: (id: string) => void
}

export const ListBoxContext = createContext<ListBoxContextValue | null>(null)

export function buildListBoxOptionId(baseId: string, itemId: string): string {
  return `${baseId}-opt-${itemId.replace(/\s+/g, '-')}`
}

export interface ListBoxProps<T extends object = object>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'children'> {
  surface?: ListBoxSurface
  items?: Iterable<T>
  selectionMode?: CollectionSelectionMode
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
  disallowEmptySelection?: boolean
  onAction?: (id: string) => void
  disabled?: boolean
  activeKey?: string | null
  onActiveKeyChange?: (key: string | null) => void
  virtualFocus?: boolean
  filterMatch?: (textValue: string) => boolean
  children?: ReactNode | ((item: T) => ReactNode)
}

export function ListBox<T extends object = object>({
  id,
  surface = 'plain',
  items,
  selectionMode = 'single',
  value,
  defaultValue = [],
  onValueChange,
  disallowEmptySelection = false,
  onAction,
  disabled = false,
  activeKey,
  onActiveKeyChange,
  virtualFocus = false,
  filterMatch,
  className,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  onKeyDown,
  children,
  ...props
}: ListBoxProps<T>) {
  const generatedId = useId()
  const baseId = id ?? generatedId
  const listRef = useRef<HTMLDivElement>(null)
  const virtualCtx = useContext(PactVirtualizerContext)
  const isVirtualized = Boolean(virtualCtx)
  const typeaheadRef = useRef<ReturnType<typeof createTypeaheadController> | null>(null)
  if (!typeaheadRef.current) {
    typeaheadRef.current = createTypeaheadController(500)
  }

  useEffect(() => () => typeaheadRef.current?.reset(), [])

  const coreRef = useRef<ListBoxCore | null>(null)
  if (!coreRef.current) {
    coreRef.current = createListBoxCore(defaultValue)
  }
  const coreState = useCoreStore(coreRef.current.store)
  const isControlled = value !== undefined
  const selectedKeys = isControlled ? value : coreState.selectedKeys
  const focusedKey = activeKey !== undefined ? activeKey : coreState.focusedKey

  const renderedChildren = resolveCollectionNodes(items, children)
  const childArray = useMemo(() => Children.toArray(renderedChildren), [renderedChildren])
  const extractedItems = useMemo(() => {
    const all = extractCollectionItems(renderedChildren)
    return filterMatch ? all.filter((item) => filterMatch(item.textValue)) : all
  }, [renderedChildren, filterMatch])

  const virtualRowHeight = virtualCtx?.layoutOptions?.rowHeight ?? virtualCtx?.layoutOptions?.estimatedRowHeight ?? 32
  const virtualGap = virtualCtx?.layoutOptions?.gap ?? 0
  const virtualPadding = virtualCtx?.layoutOptions?.padding ?? 0
  const virtualOverscan = virtualCtx?.layoutOptions?.overscan ?? 5

  const virtualCoreRef = useRef<VirtualizerCore | null>(null)
  if (isVirtualized && !virtualCoreRef.current) {
    virtualCoreRef.current = createVirtualizerCore({
      count: childArray.length,
      getScrollElement: () => listRef.current,
      estimateSize: () => virtualRowHeight,
      gap: virtualGap,
      paddingStart: virtualPadding,
      paddingEnd: virtualPadding,
      overscan: virtualOverscan,
      observeItemSize: virtualCtx?.observeItemSize,
      initialRect: virtualCtx?.layoutOptions?.initialRect ?? { width: 320, height: 240 }
    })
  }

  useEffect(() => {
    if (!isVirtualized || !virtualCoreRef.current) return
    return virtualCoreRef.current.mount()
  }, [isVirtualized])

  const virtualObserve = Boolean(virtualCtx?.observeItemSize)
  const virtualInitialRect = virtualCtx?.layoutOptions?.initialRect

  useEffect(() => {
    if (!isVirtualized || !virtualCoreRef.current) return
    virtualCoreRef.current.updateOptions({
      count: childArray.length,
      getScrollElement: () => listRef.current,
      estimateSize: () => virtualRowHeight,
      gap: virtualGap,
      paddingStart: virtualPadding,
      paddingEnd: virtualPadding,
      overscan: virtualOverscan,
      observeItemSize: virtualObserve,
      initialRect: virtualInitialRect ?? { width: 320, height: 240 }
    })
  }, [isVirtualized, childArray.length, virtualRowHeight, virtualGap, virtualPadding, virtualOverscan, virtualObserve, virtualInitialRect])

  const virtualSnapshot = useOptionalCoreStore(virtualCoreRef.current?.store)

  const setFocusedKey = (nextKey: string | null) => {
    if (activeKey === undefined) {
      coreRef.current?.setFocusedKey(nextKey)
    }
    onActiveKeyChange?.(nextKey)
  }

  const handleSelectOption = (itemId: string) => {
    if (disabled) return
    if (selectionMode !== 'none') {
      const next = isControlled
        ? toggleCollectionSelection({
          current: selectedKeys,
          id: itemId,
          selectionMode,
          disallowEmptySelection
        })
        : coreRef.current!.toggleKey(itemId, selectionMode, disallowEmptySelection)
      onValueChange?.(next)
    }
    onAction?.(itemId)
  }

  const focusItemByIndex = (idx: number) => {
    if (idx < 0 || idx >= extractedItems.length) return
    const target = extractedItems[idx]
    setFocusedKey(target.id)
    if (!virtualFocus && listRef.current) {
      const el = listRef.current.querySelector<HTMLElement>(
        `#${CSS.escape(buildListBoxOptionId(baseId, target.id))}`
      )
      el?.focus()
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || disabled || extractedItems.length === 0) return

    const currentIndex = focusedKey !== null
      ? extractedItems.findIndex((item) => item.id === focusedKey)
      : selectedKeys.length > 0
        ? extractedItems.findIndex((item) => item.id === selectedKeys[0])
        : -1

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      focusItemByIndex(findNextEnabledIndex(extractedItems, currentIndex, 1))
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      focusItemByIndex(findNextEnabledIndex(extractedItems, currentIndex, -1))
      return
    }
    if (event.key === 'Home') {
      event.preventDefault()
      focusItemByIndex(findFirstEnabledIndex(extractedItems))
      return
    }
    if (event.key === 'End') {
      event.preventDefault()
      focusItemByIndex(findLastEnabledIndex(extractedItems))
      return
    }
    if (event.key === 'Enter' || event.key === ' ') {
      if (currentIndex >= 0 && !extractedItems[currentIndex].disabled) {
        event.preventDefault()
        handleSelectOption(extractedItems[currentIndex].id)
      }
      return
    }
    if (!virtualFocus && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey && !event.nativeEvent.isComposing && event.key !== 'Process') {
      const matchIdx = typeaheadRef.current?.push(event.key, extractedItems, currentIndex) ?? -1
      if (matchIdx >= 0) {
        event.preventDefault()
        focusItemByIndex(matchIdx)
      }
    }
  }

  const listProps = getListBoxProps({
    id: baseId,
    surface,
    virtual: isVirtualized,
    selectionMode,
    disabled,
    ariaLabel,
    labelledBy: ariaLabelledBy
  })

  return (
    <ListBoxContext.Provider
      value={{
        baseId,
        selectionMode,
        selectedKeys,
        focusedKey,
        virtualFocus,
        disabled,
        filterMatch,
        onSelectOption: handleSelectOption,
        onFocusOption: setFocusedKey
      }}
    >
      <div
        ref={listRef}
        {...listProps}
        tabIndex={virtualFocus ? undefined : (props.tabIndex ?? -1)}
        className={clsx('pd-listbox', className)}
        onKeyDown={handleKeyDown}
        {...props}
      >
        {isVirtualized && virtualSnapshot ? (
          <div style={{ position: 'relative', width: '100%', height: virtualSnapshot.totalSize }}>
            {virtualSnapshot.items.map((vItem) => (
              <div
                key={String(vItem.key)}
                data-index={vItem.index}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  transform: `translateY(${vItem.start}px)`
                }}
              >
                {childArray[vItem.index]}
              </div>
            ))}
          </div>
        ) : renderedChildren}
      </div>
    </ListBoxContext.Provider>
  )
}

export interface ListBoxItemProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id'> {
  id: string
  textValue?: string
  disabled?: boolean
  icons?: ListBoxItemIcons
  children?: ReactNode
}

export function ListBoxItem({
  id,
  textValue,
  disabled = false,
  icons,
  className,
  onClick,
  onMouseDown,
  onMouseEnter,
  onFocus,
  children,
  ...props
}: ListBoxItemProps) {
  const ctx = useContext(ListBoxContext)
  const resolvedText = textValue ?? extractTextFromNode(children)

  if (ctx?.filterMatch && !ctx.filterMatch(resolvedText)) {
    return null
  }

  const isDisabled = Boolean(disabled || ctx?.disabled)
  const isSelected = ctx ? ctx.selectedKeys.includes(id) : false
  const isFocused = ctx ? ctx.focusedKey === id : false
  const optionId = ctx ? buildListBoxOptionId(ctx.baseId, id) : id

  const tabIndex = ctx?.virtualFocus || isDisabled
    ? undefined
    : isFocused || (ctx?.focusedKey === null && isSelected)
      ? 0
      : -1

  const handleMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    onMouseDown?.(event)
    // Keep DOM focus on combobox/search input during virtual-focus option clicks
    if (ctx?.virtualFocus) {
      event.preventDefault()
    }
  }

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    if (isDisabled) return
    onClick?.(event)
    if (!event.defaultPrevented) {
      ctx?.onSelectOption(id)
    }
  }

  const optionProps = getListBoxOptionProps({
    optionId,
    selected: isSelected,
    focused: isFocused,
    disabled: isDisabled,
    tabIndex
  })

  return (
    <div
      {...optionProps}
      className={clsx('pd-collection-item', className)}
      onMouseDown={handleMouseDown}
      onMouseEnter={(event) => {
        onMouseEnter?.(event)
        if (!isDisabled) {
          ctx?.onFocusOption(id)
        }
      }}
      onFocus={(event) => {
        onFocus?.(event)
        if (!isDisabled) {
          ctx?.onFocusOption(id)
        }
      }}
      onClick={handleClick}
      {...props}
    >
      <span className="pd-collection-item-label">
        {children}
      </span>
      {isSelected && renderIcon(icons?.check, 'check', 'pd-collection-item-check')}
    </div>
  )
}

ListBoxItem.__pactCollectionItem = true

export interface ListBoxSectionProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode
}

export function ListBoxSection({ className, children, ...props }: ListBoxSectionProps) {
  return (
    <div role="group" className={clsx('pd-collection-section', className)} {...props}>
      {children}
    </div>
  )
}

export interface ListBoxHeaderProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode
}

export function ListBoxHeader({ className, children, ...props }: ListBoxHeaderProps) {
  return (
    <div role="presentation" className={clsx('pd-collection-header', className)} {...props}>
      {children}
    </div>
  )
}

export function ListBoxSeparator({ className, ...props }: SeparatorProps) {
  return (
    <Separator className={clsx('pd-collection-separator', className)} {...props} />
  )
}

export default ListBox
