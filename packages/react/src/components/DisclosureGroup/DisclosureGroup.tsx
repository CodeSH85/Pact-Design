import { useRef, type HTMLAttributes, type ReactNode } from 'react'
import { clsx } from 'clsx'
import {
  createDisclosureGroupCore,
  getDisclosureGroupProps,
  toggleDisclosureGroupKeys,
  type DisclosureGroupCore,
  type DisclosureGroupVariant
} from '@pact-design/core/disclosure'
import { useCoreStore } from '../../internal/index.ts'
import { Disclosure } from '../Disclosure/Disclosure.tsx'
import {
  DisclosureGroupContext,
  type DisclosureIconPosition,
  type DisclosureIcons,
  type DisclosurePanelIndent,
  type DisclosureSize
} from '../Disclosure/DisclosureContext.ts'

export type { DisclosureGroupVariant }

export interface DisclosureGroupItemData {
  id: string
  title: ReactNode
  content: ReactNode
  disabled?: boolean
}

export interface DisclosureGroupProps extends HTMLAttributes<HTMLDivElement> {
  variant?: DisclosureGroupVariant
  size?: DisclosureSize
  iconPosition?: DisclosureIconPosition
  panelIndent?: DisclosurePanelIndent
  hideIcon?: boolean
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
  multiple?: boolean
  disabled?: boolean
  items?: DisclosureGroupItemData[]
  icons?: DisclosureIcons
  children?: ReactNode
}

export function DisclosureGroup({
  variant = 'separated',
  size,
  iconPosition,
  panelIndent,
  hideIcon,
  value,
  defaultValue = [],
  onValueChange,
  multiple = false,
  disabled = false,
  items,
  icons,
  className,
  children,
  ...props
}: DisclosureGroupProps) {
  const coreRef = useRef<DisclosureGroupCore | null>(null)
  if (!coreRef.current) {
    coreRef.current = createDisclosureGroupCore(defaultValue)
  }
  const coreState = useCoreStore(coreRef.current.store)
  const isControlled = value !== undefined
  const expandedKeys = isControlled ? value : coreState.expandedKeys
  const isGrouped = variant === 'grouped'

  const isItemExpanded = (itemId: string) => expandedKeys.includes(itemId)

  const toggleItem = (itemId: string) => {
    if (disabled) return
    const next = isControlled
      ? toggleDisclosureGroupKeys(expandedKeys, itemId, multiple)
      : coreRef.current!.toggleKey(itemId, multiple)
    onValueChange?.(next)
  }

  return (
    <DisclosureGroupContext.Provider
      value={{
        variant: isGrouped ? 'ghost' : undefined,
        size,
        iconPosition,
        panelIndent,
        hideIcon,
        icons,
        isGrouped,
        disabled,
        isItemExpanded,
        toggleItem
      }}
    >
      <div
        {...getDisclosureGroupProps({ variant })}
        className={clsx('pd-disclosure-group', className)}
        {...props}
      >
        {items
          ? items.map((item) => (
            <Disclosure
              key={item.id}
              id={item.id}
              title={item.title}
              icons={icons}
              disabled={item.disabled}
            >
              {item.content}
            </Disclosure>
          ))
          : children}
      </div>
    </DisclosureGroupContext.Provider>
  )
}

export default DisclosureGroup
