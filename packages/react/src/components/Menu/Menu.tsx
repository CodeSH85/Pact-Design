import {
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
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
  getMenuItemProps,
  getMenuProps,
  type MenuItemColor
} from '@pact-design/core/menu'
import { renderIcon, type IconSlot } from '../../icons/index.ts'
import {
  OverlayTrigger,
  OverlayTriggerContext,
  type DialogTriggerProps
} from '../../internal/Dialog/index.ts'
import { extractCollectionItems } from '../../internal/index.ts'
import { usePactConfig } from '../../provider/index.ts'
import { Button } from '../Button/index.ts'
import { PopoverContent, type PopoverContentProps } from '../Popover/index.ts'
import { Separator, type SeparatorProps } from '../Separator/index.ts'

export type { MenuItemColor }

export interface MenuIcons {
  chevron?: IconSlot
  check?: IconSlot
}

interface MenuContextValue {
  baseId: string
  selectionMode: CollectionSelectionMode
  selectedKeys: readonly string[]
  focusedKey: string | null
  onActivateItem: (id: string) => void
  onFocusItem: (id: string) => void
}

const MenuContext = createContext<MenuContextValue | null>(null)

function buildMenuOptionId(baseId: string, id: string): string {
  return `${baseId}-item-${id.replace(/\s+/g, '-')}`
}

export interface MenuItemProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'color'> {
  id?: string
  textValue?: string
  icon?: IconSlot
  icons?: MenuIcons
  color?: MenuItemColor
  shortcut?: string
  disabled?: boolean
  onAction?: () => void
  children?: ReactNode
}

export function MenuItem({
  id,
  icon,
  icons,
  color = 'neutral',
  shortcut,
  disabled = false,
  onAction,
  className,
  onClick,
  onMouseEnter,
  onFocus,
  children,
  ...props
}: MenuItemProps) {
  const generatedId = useId()
  const itemId = id ?? generatedId
  const ctx = useContext(MenuContext)
  const isSelected = ctx ? ctx.selectedKeys.includes(itemId) : false
  const isFocused = ctx ? ctx.focusedKey === itemId : false
  const optionId = ctx ? buildMenuOptionId(ctx.baseId, itemId) : itemId

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    if (disabled) return
    onClick?.(event)
    if (event.defaultPrevented) return
    onAction?.()
    ctx?.onActivateItem(itemId)
  }

  const itemProps = getMenuItemProps({
    optionId,
    selectionMode: ctx?.selectionMode ?? 'none',
    selected: isSelected,
    focused: isFocused,
    disabled,
    color
  })

  return (
    <div
      {...itemProps}
      className={clsx('pd-collection-item', className)}
      onMouseEnter={(event) => {
        onMouseEnter?.(event)
        if (!disabled) ctx?.onFocusItem(itemId)
      }}
      onFocus={(event) => {
        onFocus?.(event)
        if (!disabled) ctx?.onFocusItem(itemId)
      }}
      onClick={handleClick}
      {...props}
    >
      <span className="pd-menu-item-content">
        {icon && (
          <span className="pd-menu-item-icon" aria-hidden="true">
            {renderIcon(icon, 'check')}
          </span>
        )}
        <span className="pd-collection-item-label">
          {children}
        </span>
      </span>
      {shortcut && <kbd className="pd-menu-shortcut">{shortcut}</kbd>}
      {isSelected && renderIcon(icons?.check, 'check', 'pd-collection-item-check')}
    </div>
  )
}

MenuItem.__pactCollectionItem = true

export interface MenuSectionProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode
}

export function MenuSection({ className, children, ...props }: MenuSectionProps) {
  return (
    <div role="group" className={clsx('pd-collection-section', className)} {...props}>
      {children}
    </div>
  )
}

export interface MenuHeaderProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode
}

export function MenuHeader({ className, children, ...props }: MenuHeaderProps) {
  return (
    <div role="presentation" className={clsx('pd-collection-header', className)} {...props}>
      {children}
    </div>
  )
}

export function MenuSeparator({ className, ...props }: SeparatorProps) {
  return (
    <Separator className={clsx('pd-collection-separator', className)} {...props} />
  )
}

export interface MenuListProps extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue'> {
  selectionMode?: CollectionSelectionMode
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
  disallowEmptySelection?: boolean
  onAction?: (id: string) => void
  children?: ReactNode
}

export function MenuList({
  id,
  selectionMode = 'none',
  value,
  defaultValue = [],
  onValueChange,
  disallowEmptySelection = false,
  onAction,
  className,
  'aria-label': ariaLabel,
  onKeyDown,
  onMouseLeave,
  children,
  ...props
}: MenuListProps) {
  const generatedId = useId()
  const baseId = id ?? generatedId
  const menuRef = useRef<HTMLDivElement>(null)
  const overlayCtx = useContext(OverlayTriggerContext)
  const typeaheadRef = useRef<ReturnType<typeof createTypeaheadController> | null>(null)
  if (!typeaheadRef.current) {
    typeaheadRef.current = createTypeaheadController(500)
  }

  useEffect(() => () => typeaheadRef.current?.reset(), [])

  const [uncontrolledKeys, setUncontrolledKeys] = useState<string[]>(defaultValue)
  const isControlled = value !== undefined
  const selectedKeys = isControlled ? value : uncontrolledKeys
  const [focusedKey, setFocusedKey] = useState<string | null>(null)

  const extractedItems = useMemo(() => extractCollectionItems(children), [children])
  const extractedItemsRef = useRef(extractedItems)
  extractedItemsRef.current = extractedItems
  const openOriginRef = useRef(overlayCtx?.openOrigin ?? 'pointer')
  openOriginRef.current = overlayCtx?.openOrigin ?? 'pointer'

  useEffect(() => {
    const itemsList = extractedItemsRef.current
    const openedByKeyboard = openOriginRef.current === 'keyboard'
    const firstIdx = findFirstEnabledIndex(itemsList)
    if (!openedByKeyboard || firstIdx < 0) {
      setFocusedKey(null)
      menuRef.current?.focus({ preventScroll: true })
      return
    }
    const first = itemsList[firstIdx]
    setFocusedKey(first.id)
    const el = menuRef.current?.querySelector<HTMLElement>(
      `#${CSS.escape(buildMenuOptionId(baseId, first.id))}`
    )
    el?.focus({ preventScroll: true })
  }, [baseId])

  const focusItemByIndex = (idx: number) => {
    if (idx < 0 || idx >= extractedItems.length) return
    const target = extractedItems[idx]
    setFocusedKey(target.id)
    const el = menuRef.current?.querySelector<HTMLElement>(
      `#${CSS.escape(buildMenuOptionId(baseId, target.id))}`
    )
    el?.focus()
  }

  const handleActivateItem = (itemId: string) => {
    if (selectionMode !== 'none') {
      const next = toggleCollectionSelection({
        current: selectedKeys,
        id: itemId,
        selectionMode,
        disallowEmptySelection
      })
      if (!isControlled) setUncontrolledKeys(next)
      onValueChange?.(next)
    }
    onAction?.(itemId)
    if (selectionMode !== 'multiple') {
      overlayCtx?.close()
      overlayCtx?.triggerEl?.focus()
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || extractedItems.length === 0) return

    const currentIndex = focusedKey !== null
      ? extractedItems.findIndex((item) => item.id === focusedKey)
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
        const target = extractedItems[currentIndex]
        const el = menuRef.current?.querySelector<HTMLElement>(
          `#${CSS.escape(buildMenuOptionId(baseId, target.id))}`
        )
        el?.click()
      }
      return
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey && !event.nativeEvent.isComposing && event.key !== 'Process') {
      const matchIdx = typeaheadRef.current?.push(event.key, extractedItems, currentIndex) ?? -1
      if (matchIdx >= 0) {
        event.preventDefault()
        focusItemByIndex(matchIdx)
      }
    }
  }

  return (
    <MenuContext.Provider
      value={{
        baseId,
        selectionMode,
        selectedKeys,
        focusedKey,
        onActivateItem: handleActivateItem,
        onFocusItem: setFocusedKey
      }}
    >
      <div
        ref={menuRef}
        {...getMenuProps({ id: baseId, ariaLabel })}
        className={clsx('pd-menu', className)}
        onKeyDown={handleKeyDown}
        onMouseLeave={(event) => {
          onMouseLeave?.(event)
          setFocusedKey(null)
          if (
            menuRef.current &&
            document.activeElement !== menuRef.current &&
            menuRef.current.contains(document.activeElement)
          ) {
            menuRef.current.focus({ preventScroll: true })
          }
        }}
        {...props}
      >
        {children}
      </div>
    </MenuContext.Provider>
  )
}

export function MenuPopover({ children, ...props }: PopoverContentProps) {
  return (
    <PopoverContent {...props}>
      {children}
    </PopoverContent>
  )
}

export function MenuTrigger(props: DialogTriggerProps) {
  return <OverlayTrigger {...props} haspopup="menu" openOnArrowKeys />
}

export interface MenuItemData {
  type?: 'item' | 'separator' | 'group'
  id?: string
  label?: string
  icon?: IconSlot
  color?: MenuItemColor
  shortcut?: string
  disabled?: boolean
  onClick?: () => void
  items?: MenuItemData[]
}

export interface MenuProps extends Omit<DialogTriggerProps, 'children'> {
  trigger?: ReactNode
  triggerLabel?: string
  items?: MenuItemData[]
  icons?: MenuIcons
  placement?: PopoverContentProps['placement']
  offset?: number
  disabled?: boolean
  selectionMode?: CollectionSelectionMode
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
  disallowEmptySelection?: boolean
  onAction?: (id: string) => void
  children?: ReactNode
}

export function Menu({
  trigger,
  triggerLabel,
  items,
  icons,
  placement = 'bottom-start',
  offset = 6,
  selectionMode,
  value,
  defaultValue,
  onValueChange,
  disallowEmptySelection,
  onAction,
  disabled = false,
  children,
  ...props
}: MenuProps) {
  const { messages } = usePactConfig()
  const resolvedTriggerLabel = triggerLabel ?? messages.actions

  if (items) {
    return (
      <MenuTrigger {...props}>
        {trigger ?? (
          <Button variant="subtle" color="neutral" size="md" disabled={disabled}>
            <span>{resolvedTriggerLabel}</span>
            {renderIcon(icons?.chevron, 'chevronDown', 'pd-menu-trigger-icon')}
          </Button>
        )}

        <MenuPopover placement={placement} offset={offset}>
          <MenuList
            selectionMode={selectionMode}
            value={value}
            defaultValue={defaultValue}
            onValueChange={onValueChange}
            disallowEmptySelection={disallowEmptySelection}
            onAction={onAction}
          >
            {items.map((item, idx) => {
              if (item.type === 'separator') {
                return <MenuSeparator key={`sep-${idx}`} />
              }

              if (item.type === 'group') {
                return (
                  <MenuSection key={item.id ?? item.label ?? `grp-${idx}`}>
                    {item.label && <MenuHeader>{item.label}</MenuHeader>}
                    {item.items?.map((subItem, subIdx) => {
                      if (subItem.type === 'separator') {
                        return <MenuSeparator key={`sub-sep-${subIdx}`} />
                      }
                      const subKey = subItem.id ?? subItem.label ?? `sub-${subIdx}`
                      return (
                        <MenuItem
                          key={subKey}
                          id={subKey}
                          icon={subItem.icon}
                          icons={icons}
                          disabled={subItem.disabled}
                          color={subItem.color}
                          shortcut={subItem.shortcut}
                          onAction={subItem.onClick}
                        >
                          {subItem.label}
                        </MenuItem>
                      )
                    })}
                  </MenuSection>
                )
              }

              const itemKey = item.id ?? item.label ?? `item-${idx}`
              return (
                <MenuItem
                  key={itemKey}
                  id={itemKey}
                  icon={item.icon}
                  icons={icons}
                  disabled={item.disabled}
                  color={item.color}
                  shortcut={item.shortcut}
                  onAction={item.onClick}
                >
                  {item.label}
                </MenuItem>
              )
            })}
          </MenuList>
        </MenuPopover>
      </MenuTrigger>
    )
  }

  return (
    <MenuTrigger {...props}>
      {trigger}
      {children}
    </MenuTrigger>
  )
}

export default Menu
