import {
  Children,
  createContext,
  Fragment,
  isValidElement,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode
} from 'react'
import { clsx } from 'clsx'
import { getDirection } from '@pact-design/core/kernel'
import {
  createTreeCore,
  getTreeItemProps,
  getTreeProps,
  resolveTreeKeyAction,
  type TreeCore,
  type TreeNodeEntry,
  type TreeSelectionMode
} from '@pact-design/core/tree'
import { renderIcon, type IconSlot } from '../../icons/index.ts'
import { extractTextFromNode, useCoreStore } from '../../internal/index.ts'
import { usePactConfig } from '../../provider/index.ts'
import { Button } from '../Button/index.ts'
import { Checkbox } from '../Checkbox/index.ts'

export type { TreeSelectionMode }

export interface TreeIcons {
  chevron?: IconSlot
}

interface FlattenedTreeRow {
  entry: TreeNodeEntry
  element: ReactElement<TreeItemProps>
  contentNode: ReactNode
}

interface TreeContextValue {
  baseId: string
  selectionMode: TreeSelectionMode
  selectedKeys: readonly string[]
  expandedKeys: readonly string[]
  focusedKey: string | null
  disabled: boolean
  onToggleExpand: (id: string) => void
  onSelect: (id: string) => void
  onFocus: (id: string) => void
}

interface TreeRowContextValue {
  id: string
  level: number
  hasChildren: boolean
  isExpanded: boolean
  isSelected: boolean
  isDisabled: boolean
  selectionMode: TreeSelectionMode
  onToggleExpand: () => void
  onToggleSelect: () => void
}

const TreeContext = createContext<TreeContextValue | null>(null)
const TreeRowContext = createContext<TreeRowContextValue | null>(null)

function buildTreeOptionId(baseId: string, id: string): string {
  return `${baseId}-tree-${id.replace(/\s+/g, '-')}`
}

export interface TreeItemProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id'> {
  id: string
  textValue?: string
  disabled?: boolean
  children: ReactNode
}

export function TreeItem({ children }: TreeItemProps) {
  return <>{children}</>
}
TreeItem.__pactTreeItem = true

export interface TreeItemContentRenderProps {
  level: number
  hasChildItems: boolean
  isExpanded: boolean
  isSelected: boolean
  isDisabled: boolean
  selectionMode: TreeSelectionMode
}

export interface TreeItemContentProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  icons?: TreeIcons
  children: ReactNode | ((props: TreeItemContentRenderProps) => ReactNode)
}

export function TreeItemContent({ icons, className, children, ...props }: TreeItemContentProps) {
  const row = useContext(TreeRowContext)
  const { messages } = usePactConfig()
  const renderProps: TreeItemContentRenderProps = {
    level: row?.level ?? 1,
    hasChildItems: row?.hasChildren ?? false,
    isExpanded: row?.isExpanded ?? false,
    isSelected: row?.isSelected ?? false,
    isDisabled: row?.isDisabled ?? false,
    selectionMode: row?.selectionMode ?? 'none'
  }

  return (
    <div className={clsx('pd-tree-item-content', className)} {...props}>
      {renderProps.selectionMode === 'multiple' && (
        <span onClick={(e) => e.stopPropagation()}>
          <Checkbox
            aria-label={messages.selectItem}
            checked={renderProps.isSelected}
            disabled={renderProps.isDisabled}
            onCheckedChange={() => row?.onToggleSelect()}
          />
        </span>
      )}

      {renderProps.hasChildItems ? (
        <Button
          variant="ghost"
          color="neutral"
          size="xs"
          radius="2xs"
          icon
          disabled={renderProps.isDisabled}
          aria-label={renderProps.isExpanded ? messages.collapse : messages.expand}
          className="pd-tree-chevron-btn"
          onClick={(event) => {
            event.stopPropagation()
            row?.onToggleExpand()
          }}
        >
          {renderIcon(icons?.chevron, 'chevronRight', 'pd-tree-chevron-icon', {
            'data-expanded': renderProps.isExpanded ? '' : undefined
          })}
        </Button>
      ) : (
        <span className="pd-tree-chevron-spacer" aria-hidden="true" />
      )}

      <span className="pd-tree-item-label">
        {typeof children === 'function' ? children(renderProps) : children}
      </span>
    </div>
  )
}
TreeItemContent.__pactTreeItemContent = true

function isTreeItemElement(node: ReactNode): node is ReactElement<TreeItemProps> {
  if (!isValidElement(node)) return false
  const type = node.type as { __pactTreeItem?: boolean }
  return Boolean(type?.__pactTreeItem)
}

function isTreeItemContentElement(node: ReactNode): node is ReactElement<TreeItemContentProps> {
  if (!isValidElement(node)) return false
  const type = node.type as { __pactTreeItemContent?: boolean }
  return Boolean(type?.__pactTreeItemContent)
}

function collectSiblingTreeItems(nodes: ReactNode): ReactElement<TreeItemProps>[] {
  const result: ReactElement<TreeItemProps>[] = []
  Children.forEach(nodes, (child) => {
    if (!isValidElement(child)) return
    if (child.type === Fragment) {
      result.push(...collectSiblingTreeItems((child.props as { children?: ReactNode }).children))
      return
    }
    if (isTreeItemElement(child)) {
      result.push(child)
      return
    }
    const childProps = child.props as { children?: ReactNode }
    if (childProps?.children !== undefined && !isTreeItemContentElement(child)) {
      result.push(...collectSiblingTreeItems(childProps.children))
    }
  })
  return result
}

function splitTreeItemChildren(children: ReactNode): {
  contentNodes: ReactNode[]
  nestedItems: ReactElement<TreeItemProps>[]
} {
  const contentNodes: ReactNode[] = []
  const nestedItems: ReactElement<TreeItemProps>[] = []

  const visit = (nodes: ReactNode) => {
    Children.forEach(nodes, (child) => {
      if (child == null || typeof child === 'boolean') return
      if (isValidElement(child) && child.type === Fragment) {
        visit((child.props as { children?: ReactNode }).children)
        return
      }
      if (isTreeItemElement(child)) {
        nestedItems.push(child)
        return
      }
      if (isTreeItemContentElement(child)) {
        contentNodes.push(child)
        return
      }
      if (isValidElement(child)) {
        const innerItems = collectSiblingTreeItems((child.props as { children?: ReactNode }).children)
        if (innerItems.length > 0) {
          nestedItems.push(...innerItems)
          return
        }
      }
      contentNodes.push(child)
    })
  }

  visit(children)
  return { contentNodes, nestedItems }
}

function flattenTreeRows(
  nodes: ReactNode,
  expandedKeys: readonly string[],
  level = 1,
  parentId: string | null = null
): FlattenedTreeRow[] {
  const siblings = collectSiblingTreeItems(nodes)
  const setSize = siblings.length
  const rows: FlattenedTreeRow[] = []

  siblings.forEach((el, idx) => {
    const { contentNodes, nestedItems } = splitTreeItemChildren(el.props.children)
    const hasChildren = nestedItems.length > 0
    const textValue = el.props.textValue ?? extractTextFromNode(contentNodes)

    rows.push({
      entry: {
        id: el.props.id,
        textValue,
        level,
        parentId,
        hasChildren,
        disabled: Boolean(el.props.disabled),
        posInSet: idx + 1,
        setSize
      },
      element: el,
      contentNode: contentNodes
    })

    if (hasChildren && expandedKeys.includes(el.props.id)) {
      rows.push(...flattenTreeRows(nestedItems, expandedKeys, level + 1, el.props.id))
    }
  })

  return rows
}

export interface TreeProps extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue'> {
  selectionMode?: TreeSelectionMode
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (keys: string[]) => void
  expandedKeys?: string[]
  defaultExpandedKeys?: string[]
  onExpandedChange?: (keys: string[]) => void
  disallowEmptySelection?: boolean
  disabled?: boolean
  renderEmptyState?: () => ReactNode
  children?: ReactNode
}

export function Tree({
  id,
  selectionMode = 'none',
  value,
  defaultValue = [],
  onValueChange,
  expandedKeys,
  defaultExpandedKeys = [],
  onExpandedChange,
  disallowEmptySelection = false,
  disabled = false,
  renderEmptyState,
  className,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  onKeyDown,
  children,
  ...props
}: TreeProps) {
  const generatedId = useId()
  const baseId = id ?? generatedId
  const treeRef = useRef<HTMLDivElement>(null)

  const coreRef = useRef<TreeCore | null>(null)
  if (!coreRef.current) {
    coreRef.current = createTreeCore({
      defaultExpandedKeys,
      defaultSelectedKeys: defaultValue
    })
  }
  const coreState = useCoreStore(coreRef.current.store)
  const isExpandedControlled = expandedKeys !== undefined
  const activeExpandedKeys = isExpandedControlled ? expandedKeys : coreState.expandedKeys

  const isSelectedControlled = value !== undefined
  const activeSelectedKeys = isSelectedControlled ? value : coreState.selectedKeys

  const rows = useMemo(
    () => flattenTreeRows(children, activeExpandedKeys),
    [children, activeExpandedKeys]
  )
  const entries = useMemo(() => rows.map((r) => r.entry), [rows])

  const [focusedKey, setFocusedKey] = useState<string | null>(null)
  const resolvedFocusedKey = focusedKey ?? activeSelectedKeys[0] ?? entries.find((e) => !e.disabled)?.id ?? null

  const updateExpanded = (next: string[]) => {
    if (!isExpandedControlled) {
      coreRef.current?.setExpandedKeys(next)
    }
    onExpandedChange?.(next)
  }

  const handleToggleExpand = (itemId: string) => {
    if (disabled) return
    const next = activeExpandedKeys.includes(itemId)
      ? activeExpandedKeys.filter((k) => k !== itemId)
      : [...activeExpandedKeys, itemId]
    updateExpanded(next)
  }

  const handleSelect = (itemId: string) => {
    if (disabled || selectionMode === 'none') return
    const core = coreRef.current
    if (!core) return
    core.setSelectedKeys(activeSelectedKeys)
    const next = core.toggleSelect(itemId, selectionMode, disallowEmptySelection)
    onValueChange?.(next)
  }

  const focusIndex = (idx: number) => {
    const target = entries[idx]
    if (!target) return
    setFocusedKey(target.id)
    const el = treeRef.current?.querySelector<HTMLElement>(
      `#${CSS.escape(buildTreeOptionId(baseId, target.id))}`
    )
    el?.focus()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || disabled || entries.length === 0) return

    const currentIndex = resolvedFocusedKey !== null
      ? entries.findIndex((item) => item.id === resolvedFocusedKey)
      : -1

    const action = resolveTreeKeyAction({
      key: event.key,
      items: entries,
      currentIndex,
      expandedKeys: activeExpandedKeys,
      dir: getDirection(event.currentTarget)
    })
    if (!action) return

    event.preventDefault()
    if (action.type === 'focus') {
      focusIndex(action.index)
    } else if (action.type === 'expand') {
      updateExpanded([...activeExpandedKeys, action.id])
    } else if (action.type === 'collapse') {
      updateExpanded(activeExpandedKeys.filter((k) => k !== action.id))
    } else if (action.type === 'select') {
      handleSelect(action.id)
    }
  }

  const treeProps = getTreeProps({
    id: baseId,
    ariaLabel,
    ariaLabelledBy,
    selectionMode,
    empty: rows.length === 0
  })

  return (
    <TreeContext.Provider
      value={{
        baseId,
        selectionMode,
        selectedKeys: activeSelectedKeys,
        expandedKeys: activeExpandedKeys,
        focusedKey: resolvedFocusedKey,
        disabled,
        onToggleExpand: handleToggleExpand,
        onSelect: handleSelect,
        onFocus: setFocusedKey
      }}
    >
      <div
        ref={treeRef}
        {...treeProps}
        className={clsx('pd-tree', className)}
        onKeyDown={handleKeyDown}
        {...props}
      >
        {rows.length === 0 && renderEmptyState
          ? renderEmptyState()
          : rows.map(({ entry, element, contentNode }) => {
            const {
              id: _itemId,
              textValue: _tv,
              disabled: itemDisabled,
              className: itemClassName,
              style: itemStyle,
              onClick: itemOnClick,
              children: _itemChildren,
              ...itemRest
            } = element.props
            const isItemDisabled = Boolean(disabled || itemDisabled)
            const isExpanded = activeExpandedKeys.includes(entry.id)
            const isSelected = activeSelectedKeys.includes(entry.id)
            const isFocused = resolvedFocusedKey === entry.id

            const itemProps = getTreeItemProps({
              optionId: buildTreeOptionId(baseId, entry.id),
              level: entry.level,
              posInSet: entry.posInSet,
              setSize: entry.setSize,
              hasChildren: entry.hasChildren,
              expanded: isExpanded,
              selected: isSelected,
              focused: isFocused,
              disabled: isItemDisabled
            })

            const mergedStyle: CSSProperties = {
              paddingInlineStart: `calc(${(entry.level - 1) * 1}rem + 0.5rem)`,
              ...itemStyle
            }

            return (
              <TreeRowContext.Provider
                key={entry.id}
                value={{
                  id: entry.id,
                  level: entry.level,
                  hasChildren: entry.hasChildren,
                  isExpanded,
                  isSelected,
                  isDisabled: isItemDisabled,
                  selectionMode,
                  onToggleExpand: () => handleToggleExpand(entry.id),
                  onToggleSelect: () => handleSelect(entry.id)
                }}
              >
                <div
                  {...itemProps}
                  className={clsx('pd-tree-item', itemClassName)}
                  style={mergedStyle}
                  onFocus={() => {
                    if (!isItemDisabled) setFocusedKey(entry.id)
                  }}
                  onClick={(event) => {
                    itemOnClick?.(event)
                    if (event.defaultPrevented || isItemDisabled) return
                    setFocusedKey(entry.id)
                    if (selectionMode !== 'none') {
                      handleSelect(entry.id)
                    } else if (entry.hasChildren) {
                      handleToggleExpand(entry.id)
                    }
                  }}
                  {...itemRest}
                >
                  {contentNode}
                </div>
              </TreeRowContext.Provider>
            )
          })}
      </div>
    </TreeContext.Provider>
  )
}

export function TreeSection({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div role="group" className={clsx(className)} {...props}>
      {children}
    </div>
  )
}

export function TreeHeader({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div role="presentation" className={clsx('pd-collection-header', className)} {...props}>
      {children}
    </div>
  )
}

export function TreeCollection<T>({
  items,
  children
}: {
  items: Iterable<T>
  children: (item: T) => ReactNode
}) {
  return <>{Array.from(items).map((item) => children(item))}</>
}

export default Tree
