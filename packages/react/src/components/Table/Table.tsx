import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type TableHTMLAttributes,
  type TdHTMLAttributes,
  type ThHTMLAttributes
} from 'react'
import { clsx } from 'clsx'
import { getDirection, toggleCollectionSelection } from '@pact-design/core/kernel'
import {
  computeNextTableSort,
  createTanStackTableInstance,
  getTableCellProps,
  getTableColumnProps,
  getTableProps,
  getTableResizerProps,
  getTableRowProps,
  sortDescriptorToTanStack,
  TABLE_SELECTION_COLUMN_WIDTH_PX,
  TABLE_VIRTUAL_DENSITY_DEFAULTS,
  type TableCellAlign,
  type TableSelectionMode,
  type TableSize,
  type TableSortDescriptor,
  type TableSortDirection
} from '@pact-design/core/table'
import {
  createVirtualizerCore,
  type VirtualLayoutOptions,
  type VirtualizerCore
} from '@pact-design/core/virtualizer'
import { renderIcon, type IconSlot } from '../../icons/index.ts'
import { usePactConfig } from '../../provider/index.ts'
import { dataAttrs, PactVirtualizerContext, useOptionalCoreStore } from '../../internal/index.ts'
import { Checkbox } from '../Checkbox/index.ts'
import { Virtualizer } from '../Virtualizer/index.ts'

export type {
  TableCellAlign,
  TableSelectionMode,
  TableSize,
  TableSortDescriptor,
  TableSortDirection
}

export interface TableSortIcons {
  sort?: IconSlot
  sortAsc?: IconSlot
  sortDesc?: IconSlot
}

export interface TableVirtualOptions extends VirtualLayoutOptions {
  height?: number | string
  shouldObserveItemSize?: boolean
}

export type TableVirtualProp = boolean | TableVirtualOptions

export interface TableColumnDef<T extends object = object> {
  id: string
  header: ReactNode
  accessor?: keyof T | ((item: T) => ReactNode)
  renderCell?: (item: T) => ReactNode
  allowsSorting?: boolean
  isRowHeader?: boolean
  align?: TableCellAlign
  truncate?: boolean
  width?: number | string
  defaultWidth?: number | string
  minWidth?: number
  maxWidth?: number
  resizable?: boolean
  textValue?: string
}

const DEFAULT_SELECTION_COLUMN_LABEL = 'Selection'

function resolveCellValue<T extends object>(item: T, column: TableColumnDef<T>): ReactNode {
  if (column.renderCell) return column.renderCell(item)
  if (typeof column.accessor === 'function') return column.accessor(item)
  if (column.accessor !== undefined) return item[column.accessor] as ReactNode
  return (item as Record<string, unknown>)[column.id] as ReactNode
}

function resolveRowKey<T extends object>(
  item: T,
  index: number,
  getRowId?: (item: T, index: number) => string
): string {
  if (getRowId) return getRowId(item, index)
  const candidate = (item as { id?: string | number }).id
  return candidate !== undefined ? String(candidate) : String(index)
}

function toCssSize(value: number | string | undefined): string | undefined {
  if (value === undefined) return undefined
  return typeof value === 'number' ? `${value}px` : value
}

interface TableContextValue {
  size: TableSize
  isVirtual: boolean
  selectionMode: TableSelectionMode
  selectionBehavior: 'toggle' | 'replace'
  selectedKeys: readonly string[]
  allRowIds: readonly string[]
  sortDescriptor?: TableSortDescriptor
  columnWidths: Record<string, number>
  columnTemplate?: string
  virtualRowHeight: number
  virtualHeadingHeight: number
  scrollElementRef: { current: HTMLElement | null }
  observeItemSize: boolean
  onToggleSort: (columnId: string) => void
  onToggleRowSelection: (rowId: string) => void
  onToggleAllSelection: () => void
  onResizeColumn: (columnId: string, nextWidth: number) => void
  onRowAction?: (rowId: string) => void
}

const TableContext = createContext<TableContextValue | null>(null)
const ResizableContainerContext = createContext(false)

interface TableColumnContextValue {
  columnId: string
  label: string
  width: number
  minWidth: number
  maxWidth: number
}

const TableColumnContext = createContext<TableColumnContextValue | null>(null)

export function useTableOptions() {
  const ctx = useContext(TableContext)
  return {
    selectionMode: ctx?.selectionMode ?? 'none',
    selectionBehavior: ctx?.selectionBehavior ?? 'toggle'
  }
}

export interface ResizableTableContainerProps extends HTMLAttributes<HTMLDivElement> {
  bordered?: boolean
}

export function ResizableTableContainer({
  bordered = false,
  className,
  children,
  ...props
}: ResizableTableContainerProps) {
  return (
    <ResizableContainerContext.Provider value={true}>
      <div
        {...dataAttrs({ bordered })}
        className={clsx('pd-table-container', className)}
        {...props}
      >
        {children}
      </div>
    </ResizableContainerContext.Provider>
  )
}

export interface TableColumnResizerProps extends HTMLAttributes<HTMLDivElement> {}

export function TableColumnResizer({ className, onPointerDown, onKeyDown, ...props }: TableColumnResizerProps) {
  const tableCtx = useContext(TableContext)
  const colCtx = useContext(TableColumnContext)
  const [resizing, setResizing] = useState(false)
  const dragCleanupRef = useRef<(() => void) | null>(null)

  useEffect(() => () => dragCleanupRef.current?.(), [])

  const currentWidth = colCtx ? (tableCtx?.columnWidths[colCtx.columnId] ?? colCtx.width) : 140
  const minWidth = colCtx?.minWidth ?? 60
  const maxWidth = colCtx?.maxWidth ?? Number.MAX_SAFE_INTEGER

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    onPointerDown?.(event)
    if (event.defaultPrevented || !colCtx || !tableCtx) return
    event.stopPropagation()
    event.preventDefault()

    dragCleanupRef.current?.()
    const handleEl = event.currentTarget
    const headerEl = handleEl.closest<HTMLElement>('.pd-table-column')
    const startX = event.clientX
    const startWidth = headerEl ? headerEl.getBoundingClientRect().width : currentWidth
    const dir = getDirection(handleEl)

    setResizing(true)
    handleEl.setPointerCapture?.(event.pointerId)

    const handleMove = (moveEvent: globalThis.PointerEvent) => {
      const rawDelta = moveEvent.clientX - startX
      const delta = dir === 'rtl' ? -rawDelta : rawDelta
      const clamped = Math.min(maxWidth, Math.max(minWidth, Math.round(startWidth + delta)))
      tableCtx.onResizeColumn(colCtx.columnId, clamped)
    }

    const cleanup = () => {
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
      window.removeEventListener('pointercancel', handleUp)
      dragCleanupRef.current = null
    }

    const handleUp = () => {
      setResizing(false)
      cleanup()
    }

    dragCleanupRef.current = cleanup
    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
    window.addEventListener('pointercancel', handleUp)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || !colCtx || !tableCtx) return
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault()
      event.stopPropagation()
      const dir = getDirection(event.currentTarget)
      const step = event.key === 'ArrowRight' ? 12 : -12
      const delta = dir === 'rtl' ? -step : step
      const clamped = Math.min(maxWidth, Math.max(minWidth, currentWidth + delta))
      tableCtx.onResizeColumn(colCtx.columnId, clamped)
    }
  }

  const resizerProps = getTableResizerProps({
    resizing,
    columnLabel: colCtx?.label ?? 'column',
    width: currentWidth,
    minWidth,
    maxWidth
  })

  return (
    <div
      {...resizerProps}
      className={clsx('pd-table-resizer', className)}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={handlePointerDown}
      onKeyDown={handleKeyDown}
      {...props}
    />
  )
}

export interface TableHeaderProps<T extends object = object>
  extends Omit<HTMLAttributes<HTMLTableSectionElement>, 'children'> {
  columns?: Iterable<T>
  showSelectionColumn?: boolean
  selectionColumnLabel?: string
  children?: ReactNode | ((item: T) => ReactElement)
}

export function TableHeader<T extends object = object>({
  columns,
  showSelectionColumn = true,
  selectionColumnLabel = DEFAULT_SELECTION_COLUMN_LABEL,
  className,
  children,
  ...props
}: TableHeaderProps<T>) {
  const ctx = useContext(TableContext)
  const { messages } = usePactConfig()
  const hasSelectionColumn = Boolean(
    showSelectionColumn &&
    ctx &&
    ctx.selectionMode !== 'none' &&
    ctx.selectionBehavior === 'toggle'
  )

  const allSelected = Boolean(
    ctx &&
    ctx.allRowIds.length > 0 &&
    ctx.allRowIds.every((id) => ctx.selectedKeys.includes(id))
  )
  const someSelected = Boolean(
    ctx &&
    !allSelected &&
    ctx.allRowIds.some((id) => ctx.selectedKeys.includes(id))
  )

  const renderedCols = columns !== undefined && typeof children === 'function'
    ? Array.from(columns).map((col, idx) => {
      const el = children(col)
      return isValidElement(el) && el.key == null ? cloneElement(el, { key: idx }) : el
    })
    : (children as ReactNode)

  const colNodes = Children.toArray(renderedCols).map((child, idx) => {
    if (!isValidElement(child)) return child
    const colIndex = hasSelectionColumn ? idx + 2 : idx + 1
    return cloneElement(child as ReactElement<{ __colIndex?: number }>, { __colIndex: colIndex })
  })

  if (ctx?.isVirtual) {
    return (
      <div
        role="rowgroup"
        className={clsx('pd-table-header', className)}
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 2,
          height: ctx.virtualHeadingHeight
        }}
        {...(props as HTMLAttributes<HTMLDivElement>)}
      >
        <div
          role="row"
          aria-rowindex={1}
          style={{
            display: 'grid',
            gridTemplateColumns: ctx.columnTemplate,
            height: '100%'
          }}
        >
          {hasSelectionColumn && (
            <div
              role="columnheader"
              aria-colindex={1}
              className="pd-table-column pd-table-selection-column"
            >
              {ctx.selectionMode === 'multiple' ? (
                <Checkbox
                  aria-label={messages.selectAllRows}
                  checked={allSelected}
                  indeterminate={someSelected}
                  onCheckedChange={() => ctx.onToggleAllSelection()}
                />
              ) : (
                <span className="pd-table-visually-hidden">{selectionColumnLabel}</span>
              )}
            </div>
          )}
          {colNodes}
        </div>
      </div>
    )
  }

  return (
    <thead className={clsx('pd-table-header', className)} {...props}>
      <tr role="row">
        {hasSelectionColumn && (
          <th
            role="columnheader"
            className="pd-table-column pd-table-selection-column"
            style={{
              width: TABLE_SELECTION_COLUMN_WIDTH_PX,
              minWidth: TABLE_SELECTION_COLUMN_WIDTH_PX,
              maxWidth: TABLE_SELECTION_COLUMN_WIDTH_PX
            }}
          >
            {ctx?.selectionMode === 'multiple' ? (
              <Checkbox
                aria-label={messages.selectAllRows}
                checked={allSelected}
                indeterminate={someSelected}
                onCheckedChange={() => ctx.onToggleAllSelection()}
              />
            ) : (
              <span className="pd-table-visually-hidden">{selectionColumnLabel}</span>
            )}
          </th>
        )}
        {colNodes}
      </tr>
    </thead>
  )
}

export interface TableColumnProps extends Omit<ThHTMLAttributes<HTMLTableCellElement>, 'id' | 'align'> {
  id: string
  isRowHeader?: boolean
  allowsSorting?: boolean
  align?: TableCellAlign
  width?: number | string
  defaultWidth?: number | string
  minWidth?: number
  maxWidth?: number
  textValue?: string
  resizable?: boolean
  icons?: TableSortIcons
  __colIndex?: number
  children?: ReactNode
}

export function TableColumn({
  id,
  isRowHeader: _isRowHeader,
  allowsSorting = false,
  align = 'start',
  width,
  defaultWidth,
  minWidth = 60,
  maxWidth = Number.MAX_SAFE_INTEGER,
  textValue,
  resizable = false,
  icons,
  __colIndex,
  className,
  style,
  onClick,
  onKeyDown,
  children,
  ...props
}: TableColumnProps) {
  const ctx = useContext(TableContext)
  const sortDirection = ctx?.sortDescriptor?.column === id
    ? ctx.sortDescriptor.direction
    : undefined

  const resizedWidth = ctx?.columnWidths[id]
  const resolvedWidthCss = resizedWidth !== undefined
    ? `${resizedWidth}px`
    : toCssSize(width ?? defaultWidth)

  const numericFallbackWidth = typeof width === 'number'
    ? width
    : typeof defaultWidth === 'number'
      ? defaultWidth
      : 150

  const handleSortActivate = () => {
    if (!allowsSorting) return
    ctx?.onToggleSort(id)
  }

  const colProps = getTableColumnProps({
    align,
    allowsSorting,
    sortDirection,
    colIndex: __colIndex
  })

  const mergedStyle: CSSProperties = {
    ...(resolvedWidthCss ? { width: resolvedWidthCss } : {}),
    ...(minWidth ? { minWidth } : {}),
    ...(Number.isFinite(maxWidth) ? { maxWidth } : {}),
    ...style
  }

  const content = (
    <TableColumnContext.Provider
      value={{
        columnId: id,
        label: textValue ?? (typeof children === 'string' ? children : id),
        width: resizedWidth ?? numericFallbackWidth,
        minWidth,
        maxWidth
      }}
    >
      <span className="pd-table-column-content">
        <span className="pd-table-column-label">{children}</span>
        {allowsSorting && (
          sortDirection === 'ascending'
            ? renderIcon(icons?.sortAsc, 'chevronUp', 'pd-table-sort-icon', { 'data-active': '' })
            : sortDirection === 'descending'
              ? renderIcon(icons?.sortDesc, 'chevronDown', 'pd-table-sort-icon', { 'data-active': '' })
              : renderIcon(icons?.sort, 'sort', 'pd-table-sort-icon')
        )}
      </span>
      {resizable && <TableColumnResizer />}
    </TableColumnContext.Provider>
  )

  const interactionProps = {
    tabIndex: allowsSorting ? 0 : undefined,
    onClick: (event: React.MouseEvent<HTMLElement>) => {
      onClick?.(event as React.MouseEvent<HTMLTableCellElement>)
      if (!event.defaultPrevented) handleSortActivate()
    },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      onKeyDown?.(event as KeyboardEvent<HTMLTableCellElement>)
      if (!event.defaultPrevented && allowsSorting && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault()
        handleSortActivate()
      }
    }
  }

  if (ctx?.isVirtual) {
    return (
      <div
        {...colProps}
        {...interactionProps}
        className={clsx('pd-table-column', className)}
        style={style}
        {...(props as HTMLAttributes<HTMLDivElement>)}
      >
        {content}
      </div>
    )
  }

  return (
    <th
      {...colProps}
      {...interactionProps}
      className={clsx('pd-table-column', className)}
      style={mergedStyle}
      {...props}
    >
      {content}
    </th>
  )
}

export interface TableBodyProps<T extends object = object>
  extends Omit<HTMLAttributes<HTMLTableSectionElement>, 'children'> {
  items?: Iterable<T>
  renderEmptyState?: () => ReactNode
  children?: ReactNode | ((item: T) => ReactElement)
}

export function TableBody<T extends object = object>({
  items,
  renderEmptyState,
  className,
  children,
  ...props
}: TableBodyProps<T>) {
  const ctx = useContext(TableContext)
  const renderedRows = useMemo(() => {
    if (items !== undefined && typeof children === 'function') {
      return Array.from(items).map((item, idx) => {
        const el = children(item)
        return isValidElement(el) && el.key == null ? cloneElement(el, { key: idx }) : el
      })
    }
    return Children.toArray(children as ReactNode)
  }, [items, children])

  const isEmpty = renderedRows.length === 0
  const isVirtual = Boolean(ctx?.isVirtual)
  const rowHeight = ctx?.virtualRowHeight ?? 40

  const scrollElementRef = ctx?.scrollElementRef
  const observeItemSize = Boolean(ctx?.observeItemSize)

  const virtualCoreRef = useRef<VirtualizerCore | null>(null)
  if (isVirtual && !virtualCoreRef.current) {
    virtualCoreRef.current = createVirtualizerCore({
      count: renderedRows.length,
      getScrollElement: () => scrollElementRef?.current ?? null,
      estimateSize: () => rowHeight,
      overscan: 6,
      observeItemSize,
      initialRect: { width: 800, height: 360 }
    })
  }

  useEffect(() => {
    if (!isVirtual || !virtualCoreRef.current) return
    return virtualCoreRef.current.mount()
  }, [isVirtual])

  useEffect(() => {
    if (!isVirtual || !virtualCoreRef.current) return
    virtualCoreRef.current.updateOptions({
      count: renderedRows.length,
      getScrollElement: () => scrollElementRef?.current ?? null,
      estimateSize: () => rowHeight,
      overscan: 6,
      observeItemSize,
      initialRect: { width: 800, height: 360 }
    })
  }, [isVirtual, renderedRows.length, rowHeight, observeItemSize, scrollElementRef])

  const virtualSnapshot = useOptionalCoreStore(virtualCoreRef.current?.store)

  if (isVirtual) {
    if (isEmpty && renderEmptyState) {
      return (
        <div role="rowgroup" className={clsx('pd-table-body', className)} {...dataAttrs({ empty: true })}>
          {renderEmptyState()}
        </div>
      )
    }

    return (
      <div
        role="rowgroup"
        className={clsx('pd-table-body', className)}
        style={{ position: 'relative', width: '100%', height: virtualSnapshot?.totalSize ?? 0 }}
        {...(props as HTMLAttributes<HTMLDivElement>)}
      >
        {(virtualSnapshot?.items ?? []).map((vItem) => {
          const rowEl = renderedRows[vItem.index]
          if (!isValidElement(rowEl)) return null
          return (
            <div
              key={String(vItem.key)}
              data-index={vItem.index}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: vItem.size,
                transform: `translateY(${vItem.start}px)`
              }}
            >
              {cloneElement(rowEl as ReactElement<{ __rowIndex?: number }>, {
                __rowIndex: vItem.index
              })}
            </div>
          )
        })}
      </div>
    )
  }

  return (
    <tbody
      className={clsx('pd-table-body', className)}
      {...dataAttrs({ empty: isEmpty ? true : undefined })}
      {...props}
    >
      {isEmpty && renderEmptyState ? (
        <tr>
          <td colSpan={999}>{renderEmptyState()}</td>
        </tr>
      ) : (
        renderedRows.map((rowEl, idx) =>
          isValidElement(rowEl)
            ? cloneElement(rowEl as ReactElement<{ __rowIndex?: number }>, { __rowIndex: idx })
            : rowEl
        )
      )}
    </tbody>
  )
}

export interface TableRowProps<T extends object = object, V = unknown>
  extends Omit<HTMLAttributes<HTMLTableRowElement>, 'id' | 'children'> {
  id: string
  columns?: Iterable<T>
  value?: V
  disabled?: boolean
  showSelectionCell?: boolean
  __rowIndex?: number
  children?: ReactNode | ((column: T) => ReactElement)
}

export function TableRow<T extends object = object, V = unknown>({
  id,
  columns,
  disabled = false,
  showSelectionCell = true,
  __rowIndex = 0,
  className,
  onClick,
  onKeyDown,
  children,
  ...props
}: TableRowProps<T, V>) {
  const ctx = useContext(TableContext)
  const hasSelectionCell = Boolean(
    showSelectionCell &&
    ctx &&
    ctx.selectionMode !== 'none' &&
    ctx.selectionBehavior === 'toggle'
  )
  const isSelected = ctx && ctx.selectionMode !== 'none'
    ? ctx.selectedKeys.includes(id)
    : undefined
  const isEvenRow = __rowIndex % 2 === 1

  const renderedCells = columns !== undefined && typeof children === 'function'
    ? Array.from(columns).map((col, idx) => {
      const el = children(col)
      return isValidElement(el) && el.key == null ? cloneElement(el, { key: `${id}-${idx}` }) : el
    })
    : (children as ReactNode)

  const cellNodes = Children.toArray(renderedCells).map((cell, idx) => {
    if (!isValidElement(cell)) return cell
    const colIndex = hasSelectionCell ? idx + 2 : idx + 1
    return cloneElement(cell as ReactElement<{ __colIndex?: number }>, { __colIndex: colIndex })
  })

  const { messages } = usePactConfig()
  const rowProps = getTableRowProps({
    selected: isSelected,
    disabled,
    even: isEvenRow,
    rowIndex: __rowIndex + 2
  })

  const handleRowClick = (event: React.MouseEvent<HTMLElement>) => {
    onClick?.(event as React.MouseEvent<HTMLTableRowElement>)
    if (event.defaultPrevented || disabled) return
    const target = event.target as HTMLElement | null
    if (target?.closest('button, a, input, [role="checkbox"]')) return
    if (ctx && ctx.selectionMode !== 'none') {
      ctx.onToggleRowSelection(id)
    }
    ctx?.onRowAction?.(id)
  }

  const handleRowKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event as KeyboardEvent<HTMLTableRowElement>)
    if (event.defaultPrevented || disabled) return
    if (event.key === 'Enter' || event.key === ' ') {
      const target = event.target as HTMLElement | null
      if (target && target !== event.currentTarget) return
      event.preventDefault()
      if (ctx && ctx.selectionMode !== 'none') {
        ctx.onToggleRowSelection(id)
      }
      ctx?.onRowAction?.(id)
    }
  }

  if (ctx?.isVirtual) {
    return (
      <div
        {...rowProps}
        tabIndex={disabled ? undefined : 0}
        className={clsx('pd-table-row', isEvenRow && 'pd-table-row-even', className)}
        style={{
          display: 'grid',
          gridTemplateColumns: ctx.columnTemplate,
          height: '100%'
        }}
        onClick={handleRowClick}
        onKeyDown={handleRowKeyDown}
        {...(props as HTMLAttributes<HTMLDivElement>)}
      >
        {hasSelectionCell && (
          <div role="gridcell" aria-colindex={1} className="pd-table-cell pd-table-selection-cell">
            <Checkbox
              aria-label={messages.selectRow(id)}
              checked={Boolean(isSelected)}
              disabled={disabled}
              onCheckedChange={() => ctx.onToggleRowSelection(id)}
            />
          </div>
        )}
        {cellNodes}
      </div>
    )
  }

  return (
    <tr
      {...rowProps}
      tabIndex={disabled ? undefined : (ctx && ctx.selectionMode !== 'none' ? 0 : undefined)}
      className={clsx('pd-table-row', isEvenRow && 'pd-table-row-even', className)}
      onClick={handleRowClick}
      onKeyDown={handleRowKeyDown}
      {...props}
    >
      {hasSelectionCell && (
        <td role="gridcell" className="pd-table-cell pd-table-selection-cell">
          <Checkbox
            aria-label={messages.selectRow(id)}
            checked={Boolean(isSelected)}
            disabled={disabled}
            onCheckedChange={() => ctx?.onToggleRowSelection(id)}
          />
        </td>
      )}
      {cellNodes}
    </tr>
  )
}

export interface TableCellProps extends Omit<TdHTMLAttributes<HTMLTableCellElement>, 'align'> {
  align?: TableCellAlign
  truncate?: boolean
  isRowHeader?: boolean
  __colIndex?: number
}

export function TableCell({
  align = 'start',
  truncate = false,
  isRowHeader = false,
  __colIndex,
  className,
  children,
  ...props
}: TableCellProps) {
  const ctx = useContext(TableContext)
  const cellProps = getTableCellProps({
    align,
    truncate,
    isRowHeader,
    colIndex: __colIndex
  })

  if (ctx?.isVirtual) {
    return (
      <div
        {...cellProps}
        className={clsx('pd-table-cell', className)}
        {...(props as HTMLAttributes<HTMLDivElement>)}
      >
        {children}
      </div>
    )
  }

  return (
    <td
      {...cellProps}
      className={clsx('pd-table-cell', className)}
      {...props}
    >
      {children}
    </td>
  )
}

export interface TableFooterProps extends HTMLAttributes<HTMLTableSectionElement> {}

export function TableFooter({ className, children, ...props }: TableFooterProps) {
  const ctx = useContext(TableContext)
  if (ctx?.isVirtual) {
    return (
      <div role="rowgroup" className={clsx('pd-table-footer', className)} {...(props as HTMLAttributes<HTMLDivElement>)}>
        {children}
      </div>
    )
  }
  return (
    <tfoot className={clsx('pd-table-footer', className)} {...props}>
      {children}
    </tfoot>
  )
}

export interface TableLoadMoreItemProps extends HTMLAttributes<HTMLDivElement> {}

export function TableLoadMoreItem({ className, children, ...props }: TableLoadMoreItemProps) {
  return (
    <div className={clsx('pd-table-load-more', className)} {...props}>
      {children}
    </div>
  )
}

function extractSlotColumnsAndRowIds(children: ReactNode): {
  slotColumns: Array<{ id: string; width?: number | string; defaultWidth?: number | string }>
  slotRowIds: string[]
} {
  const slotColumns: Array<{ id: string; width?: number | string; defaultWidth?: number | string }> = []
  const slotRowIds: string[] = []

  const walk = (node: ReactNode) => {
    Children.forEach(node, (child) => {
      if (!isValidElement(child)) return
      if (child.type === TableColumn) {
        const p = child.props as TableColumnProps
        slotColumns.push({ id: p.id, width: p.width, defaultWidth: p.defaultWidth })
        return
      }
      if (child.type === TableRow) {
        const p = child.props as TableRowProps
        if (!p.disabled) slotRowIds.push(p.id)
        return
      }
      if (child.type === TableBody) {
        const p = child.props as TableBodyProps
        if (p.items && typeof p.children === 'function') {
          Array.from(p.items).forEach((item, idx) => {
            const rowEl = (p.children as (item: object) => ReactElement)(item)
            if (isValidElement(rowEl)) {
              const rp = rowEl.props as TableRowProps
              if (!rp.disabled) slotRowIds.push(rp.id ?? String(idx))
            }
          })
          return
        }
      }
      const p = child.props as { children?: ReactNode }
      if (p?.children !== undefined) {
        walk(p.children)
      }
    })
  }

  walk(children)
  return { slotColumns, slotRowIds }
}

export interface TableProps<T extends object = object>
  extends Omit<TableHTMLAttributes<HTMLTableElement>, 'children'> {
  size?: TableSize
  striped?: boolean
  bordered?: boolean
  stickyHeader?: boolean
  virtual?: TableVirtualProp
  resizable?: boolean
  selectionMode?: TableSelectionMode
  selectionBehavior?: 'toggle' | 'replace'
  disallowEmptySelection?: boolean
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (keys: string[]) => void
  onRowAction?: (rowId: string) => void
  sortDescriptor?: TableSortDescriptor
  defaultSortDescriptor?: TableSortDescriptor
  onSortChange?: (descriptor: TableSortDescriptor) => void
  columns?: ReadonlyArray<TableColumnDef<T>>
  items?: Iterable<T>
  data?: Iterable<T>
  getRowId?: (item: T, index: number) => string
  getRowDisabled?: (item: T) => boolean
  renderEmptyState?: () => ReactNode
  selectionColumnLabel?: string
  icons?: TableSortIcons
  children?: ReactNode
}

export function Table<T extends object = object>({
  size = 'md',
  striped = false,
  bordered = false,
  stickyHeader = false,
  virtual = false,
  resizable = false,
  selectionMode = 'none',
  selectionBehavior,
  disallowEmptySelection = false,
  value,
  defaultValue = [],
  onValueChange,
  onRowAction,
  sortDescriptor,
  defaultSortDescriptor,
  onSortChange,
  columns,
  items,
  data,
  getRowId,
  getRowDisabled,
  renderEmptyState,
  selectionColumnLabel,
  icons,
  className,
  style,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  children,
  ...props
}: TableProps<T>) {
  const ancestorVirtualCtx = useContext(PactVirtualizerContext)
  const isInsideResizableContainer = useContext(ResizableContainerContext)
  const scrollContainerRef = useRef<HTMLDivElement>(null)

  const isVirtual = Boolean(virtual) || Boolean(ancestorVirtualCtx)
  const hasResizableColumns = resizable || Boolean(columns?.some((column) => column.resizable))
  const virtualConfig = typeof virtual === 'object' ? virtual : ancestorVirtualCtx?.layoutOptions
  const virtualHeight = typeof virtual === 'object' ? virtual.height : undefined
  const observeItemSize = typeof virtual === 'object'
    ? Boolean(virtual.shouldObserveItemSize)
    : Boolean(ancestorVirtualCtx?.observeItemSize)

  const defaults = TABLE_VIRTUAL_DENSITY_DEFAULTS[size]
  const virtualRowHeight = virtualConfig?.rowHeight ?? virtualConfig?.estimatedRowHeight ?? defaults.rowHeight
  const virtualHeadingHeight = virtualConfig?.headingHeight ?? virtualConfig?.estimatedHeadingHeight ?? defaults.headingHeight

  const resolvedSelectionBehavior: 'toggle' | 'replace' =
    selectionBehavior ?? (selectionMode === 'multiple' ? 'toggle' : 'replace')

  const [uncontrolledSelection, setUncontrolledSelection] = useState<string[]>(defaultValue)
  const isSelectionControlled = value !== undefined
  const selectedKeys = isSelectionControlled ? value : uncontrolledSelection

  const [uncontrolledSort, setUncontrolledSort] = useState<TableSortDescriptor | undefined>(defaultSortDescriptor)
  const isSortControlled = sortDescriptor !== undefined
  const activeSort = isSortControlled ? sortDescriptor : uncontrolledSort

  const [columnWidths, setColumnWidths] = useState<Record<string, number>>({})

  const resolvedItems = items ?? data
  const rawItems = useMemo(
    () => (resolvedItems ? Array.from(resolvedItems) : []),
    [resolvedItems]
  )

  const tanstackRows = useMemo(() => {
    if (!columns) return []
    const instance = createTanStackTableInstance({
      data: rawItems,
      columns: columns.map((col) => ({
        id: col.id,
        accessor: col.accessor,
        allowsSorting: col.allowsSorting,
        size: typeof col.width === 'number' ? col.width : typeof col.defaultWidth === 'number' ? col.defaultWidth : undefined,
        minSize: col.minWidth,
        maxSize: col.maxWidth,
        resizable: col.resizable ?? resizable
      })),
      getRowId: (row, idx) => resolveRowKey(row, idx, getRowId),
      sorting: sortDescriptorToTanStack(activeSort),
      manualSorting: Boolean(onSortChange && isSortControlled)
    })

    const model = activeSort && !(onSortChange && isSortControlled)
      ? instance.getSortedRowModel()
      : instance.getCoreRowModel()

    return model.rows.map((row) => ({
      key: row.id,
      item: row.original
    }))
  }, [columns, rawItems, getRowId, activeSort, onSortChange, isSortControlled, resizable])

  const slotMeta = useMemo(
    () => (children ? extractSlotColumnsAndRowIds(children) : { slotColumns: [], slotRowIds: [] }),
    [children]
  )

  const allRowIds = useMemo(() => {
    if (columns) {
      return tanstackRows
        .filter(({ item }) => !getRowDisabled?.(item))
        .map(({ key }) => key)
    }
    return slotMeta.slotRowIds
  }, [columns, tanstackRows, getRowDisabled, slotMeta.slotRowIds])

  const hasSelectionColumn = selectionMode !== 'none' && resolvedSelectionBehavior === 'toggle'

  const columnTemplate = useMemo(() => {
    const colSpecs = columns
      ? columns.map((c) => ({ id: c.id, width: c.width, defaultWidth: c.defaultWidth }))
      : slotMeta.slotColumns
    if (colSpecs.length === 0) return undefined
    const tracks = colSpecs.map((c) => {
      const custom = columnWidths[c.id]
      if (custom !== undefined) return `${custom}px`
      const configured = c.width ?? c.defaultWidth
      if (configured !== undefined) return toCssSize(configured)!
      return 'minmax(0, 1fr)'
    })
    return hasSelectionColumn
      ? `${TABLE_SELECTION_COLUMN_WIDTH_PX}px ${tracks.join(' ')}`
      : tracks.join(' ')
  }, [columns, slotMeta.slotColumns, columnWidths, hasSelectionColumn])

  const commitSelection = (nextKeys: string[]) => {
    if (!isSelectionControlled) setUncontrolledSelection(nextKeys)
    onValueChange?.(nextKeys)
  }

  const handleToggleRowSelection = (rowId: string) => {
    if (selectionMode === 'none') return
    const next = toggleCollectionSelection({
      current: selectedKeys,
      id: rowId,
      selectionMode,
      disallowEmptySelection
    })
    commitSelection(next)
  }

  const handleToggleAllSelection = () => {
    if (selectionMode !== 'multiple') return
    const allSelected = allRowIds.length > 0 && allRowIds.every((id) => selectedKeys.includes(id))
    commitSelection(allSelected ? [] : [...allRowIds])
  }

  const handleToggleSort = (columnId: string) => {
    const next = computeNextTableSort(activeSort, columnId)
    if (!isSortControlled) setUncontrolledSort(next)
    onSortChange?.(next)
  }

  const handleResizeColumn = (columnId: string, nextWidth: number) => {
    setColumnWidths((prev) => ({ ...prev, [columnId]: nextWidth }))
  }

  const resolvedStyle = useMemo<CSSProperties | undefined>(() => {
    if (virtualHeight === undefined) return style
    const heightCss = typeof virtualHeight === 'number' ? `${virtualHeight}px` : virtualHeight
    return {
      '--pd-component-table-virtual-height': heightCss,
      ...style
    } as CSSProperties
  }, [style, virtualHeight])

  const tableContent = children ?? (
    columns ? (
      <>
        <TableHeader columns={columns} selectionColumnLabel={selectionColumnLabel}>
          {(column) => (
            <TableColumn
              key={column.id}
              id={column.id}
              isRowHeader={column.isRowHeader}
              allowsSorting={column.allowsSorting}
              align={column.align}
              width={column.width}
              defaultWidth={column.defaultWidth}
              minWidth={column.minWidth}
              maxWidth={column.maxWidth}
              textValue={column.textValue}
              resizable={column.resizable ?? resizable}
              icons={icons}
            >
              {column.header}
            </TableColumn>
          )}
        </TableHeader>
        <TableBody items={tanstackRows} renderEmptyState={renderEmptyState}>
          {({ key, item }) => (
            <TableRow
              key={key}
              id={key}
              value={item}
              columns={columns}
              disabled={getRowDisabled?.(item)}
            >
              {(column) => (
                <TableCell
                  key={`${key}-${column.id}`}
                  align={column.align}
                  truncate={column.truncate}
                  isRowHeader={column.isRowHeader}
                >
                  {resolveCellValue(item, column)}
                </TableCell>
              )}
            </TableRow>
          )}
        </TableBody>
      </>
    ) : null
  )

  const tableProps = getTableProps({
    size,
    striped,
    bordered,
    stickyHeader,
    virtual: isVirtual,
    ariaLabel,
    ariaLabelledBy
  })

  const contextValue: TableContextValue = {
    size,
    isVirtual,
    selectionMode,
    selectionBehavior: resolvedSelectionBehavior,
    selectedKeys,
    allRowIds,
    sortDescriptor: activeSort,
    columnWidths,
    columnTemplate,
    virtualRowHeight,
    virtualHeadingHeight,
    scrollElementRef: scrollContainerRef,
    observeItemSize,
    onToggleSort: handleToggleSort,
    onToggleRowSelection: handleToggleRowSelection,
    onToggleAllSelection: handleToggleAllSelection,
    onResizeColumn: handleResizeColumn,
    onRowAction
  }

  let tableElement = (
    <TableContext.Provider value={contextValue}>
      {isVirtual ? (
        <div
          ref={scrollContainerRef}
          {...tableProps}
          className={clsx('pd-table', className)}
          style={resolvedStyle}
          {...(props as HTMLAttributes<HTMLDivElement>)}
        >
          {tableContent}
        </div>
      ) : (
        <table
          {...tableProps}
          className={clsx('pd-table', className)}
          style={resolvedStyle}
          {...props}
        >
          {tableContent}
        </table>
      )}
    </TableContext.Provider>
  )

  if (Boolean(virtual) && !ancestorVirtualCtx) {
    tableElement = (
      <Virtualizer
        layout="table"
        layoutOptions={{ rowHeight: virtualRowHeight, headingHeight: virtualHeadingHeight }}
        shouldObserveItemSize={observeItemSize}
      >
        {tableElement}
      </Virtualizer>
    )
  }

  if (hasResizableColumns && !isInsideResizableContainer) {
    return <ResizableTableContainer bordered={bordered}>{tableElement}</ResizableTableContainer>
  }

  return tableElement
}

export { TableContext }
export default Table
