import {
  Children,
  createContext,
  isValidElement,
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
  createTabPartIds,
  createTabsCore,
  getTabListProps,
  getTabPanelProps,
  getTabProps,
  getTabsRootProps,
  type TabActivationMode,
  type TabOrientation,
  type TabSize,
  type TabVariant,
  type TabsCore
} from '@pact-design/core/tab'
import { useCoreStore } from '../../internal/index.ts'

export type { TabActivationMode, TabOrientation, TabSize, TabVariant }

interface TabContextValue {
  baseId: string
  variant: TabVariant
  size: TabSize
  orientation: TabOrientation
  activationMode: TabActivationMode
  disabled: boolean
  activeValue?: string
  selectTab: (id: string) => void
}

const TabContext = createContext<TabContextValue>({
  baseId: '',
  variant: 'underline',
  size: 'md',
  orientation: 'horizontal',
  activationMode: 'automatic',
  disabled: false,
  selectTab: () => {}
})

function findFirstTabId(children: ReactNode): string | undefined {
  let found: string | undefined
  Children.forEach(children, (child) => {
    if (found !== undefined || !isValidElement<{ id?: string; disabled?: boolean; children?: ReactNode }>(child)) {
      return
    }
    if (child.type === Tab && child.props.id !== undefined && !child.props.disabled) {
      found = String(child.props.id)
      return
    }
    if (child.props.children) {
      found = findFirstTabId(child.props.children)
    }
  })
  return found
}

export interface TabListProps extends HTMLAttributes<HTMLDivElement> {
  variant?: TabVariant
  size?: TabSize
  children?: ReactNode
}

export function TabList({
  variant,
  size,
  className,
  onKeyDown,
  children,
  ...props
}: TabListProps) {
  const context = useContext(TabContext)
  const listRef = useRef<HTMLDivElement>(null)
  const resolvedVariant = variant ?? context.variant
  const resolvedSize = size ?? context.size

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || !listRef.current) return

    const tabButtons = Array.from(
      listRef.current.querySelectorAll<HTMLButtonElement>('[role="tab"]')
    )
    const currentIndex = tabButtons.findIndex((btn) => btn === document.activeElement)
    if (currentIndex === -1) return

    const nextIndex = getNextRovingIndex({
      currentIndex,
      count: tabButtons.length,
      key: event.key,
      orientation: context.orientation,
      dir: getDirection(listRef.current),
      loop: true,
      isDisabled: (idx) => tabButtons[idx].disabled || tabButtons[idx].getAttribute('aria-disabled') === 'true'
    })

    if (nextIndex !== null) {
      event.preventDefault()
      const nextButton = tabButtons[nextIndex]
      nextButton.focus()
      if (context.activationMode === 'automatic') {
        const nextId = nextButton.dataset.tabId
        if (nextId !== undefined) {
          context.selectTab(nextId)
        }
      }
    }
  }

  return (
    <div
      ref={listRef}
      {...getTabListProps({
        variant: resolvedVariant,
        size: resolvedSize,
        orientation: context.orientation
      })}
      className={clsx('pd-tab-list', className)}
      onKeyDown={handleKeyDown}
      {...props}
    >
      {children}
    </div>
  )
}

export interface TabProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'id'> {
  id: string
  disabled?: boolean
  variant?: TabVariant
  size?: TabSize
  children?: ReactNode
}

export function Tab({
  id,
  disabled,
  variant,
  size,
  className,
  onClick,
  children,
  ...props
}: TabProps) {
  const context = useContext(TabContext)
  const resolvedVariant = variant ?? context.variant
  const resolvedSize = size ?? context.size
  const resolvedDisabled = Boolean(disabled ?? context.disabled)
  const selected = context.activeValue === id
  const ids = createTabPartIds(context.baseId, id)

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (resolvedDisabled) return
    onClick?.(event)
    if (!event.defaultPrevented) {
      context.selectTab(id)
    }
  }

  return (
    <button
      {...getTabProps({
        ids,
        selected,
        disabled: resolvedDisabled,
        variant: resolvedVariant,
        size: resolvedSize
      })}
      data-tab-id={id}
      className={clsx('pd-reset', 'pd-tab', className)}
      onClick={handleClick}
      {...props}
    >
      {children}
    </button>
  )
}

export interface TabPanelsProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode
}

export function TabPanels({ className, children, ...props }: TabPanelsProps) {
  return (
    <div className={clsx('pd-tab-panels', className)} {...props}>
      {children}
    </div>
  )
}

export interface TabPanelProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id'> {
  id: string
  children?: ReactNode
}

export function TabPanel({ id, className, children, ...props }: TabPanelProps) {
  const context = useContext(TabContext)
  const selected = context.activeValue === id
  const ids = createTabPartIds(context.baseId, id)

  return (
    <div
      {...getTabPanelProps({ ids, selected })}
      className={clsx('pd-tab-panel', className)}
      {...props}
    >
      {children}
    </div>
  )
}

export interface TabItemData {
  id: string
  label: ReactNode
  content: ReactNode
  disabled?: boolean
}

export interface TabsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  orientation?: TabOrientation
  activationMode?: TabActivationMode
  disabled?: boolean
  variant?: TabVariant
  size?: TabSize
  items?: TabItemData[]
  children?: ReactNode
}

export function Tabs({
  value,
  defaultValue,
  onValueChange,
  orientation = 'horizontal',
  activationMode = 'automatic',
  disabled = false,
  variant = 'underline',
  size = 'md',
  items,
  className,
  children,
  ...props
}: TabsProps) {
  const baseId = useId()
  const inferredInitial = defaultValue
    ?? (items ? items.find((item) => !item.disabled)?.id : findFirstTabId(children))

  const coreRef = useRef<TabsCore | null>(null)
  if (!coreRef.current) {
    coreRef.current = createTabsCore(inferredInitial)
  }
  const coreState = useCoreStore(coreRef.current.store)
  const isControlled = value !== undefined
  const activeValue = isControlled ? value : coreState.value

  const selectTab = (nextId: string) => {
    if (disabled || nextId === activeValue) return
    if (!isControlled) {
      coreRef.current?.setValue(nextId)
    }
    onValueChange?.(nextId)
  }

  return (
    <TabContext.Provider
      value={{
        baseId,
        variant,
        size,
        orientation,
        activationMode,
        disabled,
        activeValue,
        selectTab
      }}
    >
      <div
        {...getTabsRootProps({ orientation })}
        className={clsx('pd-tabs', className)}
        {...props}
      >
        {items ? (
          <>
            <TabList>
              {items.map((item) => (
                <Tab key={item.id} id={item.id} disabled={item.disabled}>
                  {item.label}
                </Tab>
              ))}
            </TabList>
            <TabPanels>
              {items.map((item) => (
                <TabPanel key={item.id} id={item.id}>
                  {item.content}
                </TabPanel>
              ))}
            </TabPanels>
          </>
        ) : (
          children
        )}
      </div>
    </TabContext.Provider>
  )
}

export default Tabs
