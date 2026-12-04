import { type CSSProperties, type ReactElement, type ReactNode, createContext, useContext, useMemo } from 'react'
import { clsx } from 'clsx'
import {
  Cell as AriaCell,
  Collection,
  CollectionRendererContext,
  Column as AriaColumn,
  ColumnResizer as AriaColumnResizer,
  ResizableTableContainer as AriaResizableTableContainer,
  Row as AriaRow,
  Table as AriaTable,
  TableBody as AriaTableBody,
  TableFooter as AriaTableFooter,
  TableHeader as AriaTableHeader,
  TableLoadMoreItem as AriaTableLoadMoreItem,
  useTableOptions,
  type CellProps as AriaCellProps,
  type ColumnProps as AriaColumnProps,
  type ColumnResizerProps as AriaColumnResizerProps,
  type Key,
  type ResizableTableContainerProps as AriaResizableTableContainerProps,
  type RowProps as AriaRowProps,
  type TableBodyProps as AriaTableBodyProps,
  type TableFooterProps as AriaTableFooterProps,
  type TableHeaderProps as AriaTableHeaderProps,
  type TableLayoutProps,
  type TableLoadMoreItemProps as AriaTableLoadMoreItemProps,
  type TableProps as AriaTableProps
} from 'react-aria-components'
import { renderIcon, type IconSlot } from '../../icons/index.ts'
import { dataAttrs, pdClass } from '../../internal/index.ts'
import { resolveDisableableProps, type DisableableProps } from '../../utils/index.ts'
import { Checkbox } from '../Checkbox/index.ts'
import { Virtualizer } from '../Virtualizer/index.ts'

export type TableSize = 'sm' | 'md' | 'lg'
export type TableCellAlign = 'start' | 'center' | 'end'

export interface TableSortIcons {
  sort?: IconSlot
  sortAsc?: IconSlot
  sortDesc?: IconSlot
}

export interface TableVirtualOptions extends TableLayoutProps {
  /** Fixed viewport height for the virtual scroll container (e.g. 400 or '24rem'). */
  height?: number | string
  /** Observe item size changes with ResizeObserver for variable-height rows. */
  shouldObserveItemSize?: boolean
}

export type TableVirtualProp = boolean | TableVirtualOptions

export interface TableColumnDef<T extends object = object> {
  id: Key
  header: ReactNode
  accessor?: keyof T | ((item: T) => ReactNode)
  renderCell?: (item: T) => ReactNode
  allowsSorting?: boolean
  isRowHeader?: boolean
  align?: TableCellAlign
  truncate?: boolean
  width?: AriaColumnProps['width']
  defaultWidth?: AriaColumnProps['defaultWidth']
  minWidth?: AriaColumnProps['minWidth']
  maxWidth?: AriaColumnProps['maxWidth']
  resizable?: boolean
  textValue?: string
}

/**
 * Numeric pixel defaults mirroring `--pd-component-table-row-height-*` and
 * `--pd-component-table-header-height-*` at the standard 16px root font size:
 * - sm: `pd.system.size.lg` (2rem = 32px) / `pd.system.size.lg` (2rem = 32px)
 * - md: `pd.system.size.2xl` (2.5rem = 40px) / `pd.system.size.xl` (2.25rem = 36px)
 * - lg: `pd.system.size.3xl` (3rem = 48px) / `pd.system.size.2xl` (2.5rem = 40px)
 *
 * React Aria's `TableLayout` requires synchronous numeric pixel measurements,
 * so consumers overriding root font size or table height tokens can supply
 * explicit `rowHeight` / `headingHeight` via the `virtual` prop.
 */
const VIRTUAL_DENSITY_DEFAULTS: Record<TableSize, { rowHeight: number, headingHeight: number }> = {
  sm: { rowHeight: 32, headingHeight: 32 },
  md: { rowHeight: 40, headingHeight: 36 },
  lg: { rowHeight: 48, headingHeight: 40 }
}

/**
 * Pixel width mirroring `--pd-component-table-selection-width`
 * (`pd.system.size.2xl` = 2.5rem = 40px at a 16px root font size) for React
 * Aria's numeric column sizing API.
 */
const SELECTION_COLUMN_WIDTH_PX = 40
const SELECTION_COLUMN_ID = '__pd-selection'
const DEFAULT_SELECTION_COLUMN_LABEL = 'Selection'

function resolveCellValue<T extends object>(item: T, column: TableColumnDef<T>): ReactNode {
  if (column.renderCell) {
    return column.renderCell(item)
  }
  if (typeof column.accessor === 'function') {
    return column.accessor(item)
  }
  if (column.accessor !== undefined) {
    return item[column.accessor] as ReactNode
  }
  return (item as Record<string, unknown>)[String(column.id)] as ReactNode
}

function resolveRowKey<T extends object>(
  item: T,
  index: number,
  getRowId?: (item: T, index: number) => Key
): Key {
  if (getRowId) {
    return getRowId(item, index)
  }
  const candidate = (item as { id?: Key }).id
  return candidate !== undefined ? candidate : index
}

const ResizableContainerContext = createContext(false)

export interface ResizableTableContainerProps extends AriaResizableTableContainerProps {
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
      <AriaResizableTableContainer
        {...dataAttrs({ bordered })}
        className={clsx('pd-table-container', className)}
        {...props}
      >
        {children}
      </AriaResizableTableContainer>
    </ResizableContainerContext.Provider>
  )
}

export interface TableColumnResizerProps extends AriaColumnResizerProps {}

export function TableColumnResizer({ className, ...props }: TableColumnResizerProps) {
  return (
    <AriaColumnResizer
      className={pdClass(className, 'pd-table-resizer')}
      {...props}
    />
  )
}

export interface TableHeaderProps<T extends object = object> extends AriaTableHeaderProps<T> {
  showSelectionColumn?: boolean
  selectionColumnLabel?: string
}

export function TableHeader<T extends object = object>({
  columns,
  dependencies,
  showSelectionColumn = true,
  selectionColumnLabel = DEFAULT_SELECTION_COLUMN_LABEL,
  className,
  children,
  ...props
}: TableHeaderProps<T>) {
  const { selectionBehavior, selectionMode } = useTableOptions()
  const hasSelectionColumn = showSelectionColumn && selectionBehavior === 'toggle'

  return (
    <AriaTableHeader
      className={pdClass(className, 'pd-table-header')}
      dependencies={dependencies}
      {...props}
    >
      {hasSelectionColumn && (
        <AriaColumn
          id={SELECTION_COLUMN_ID}
          className="pd-table-column pd-table-selection-column"
          width={SELECTION_COLUMN_WIDTH_PX}
          minWidth={SELECTION_COLUMN_WIDTH_PX}
          maxWidth={SELECTION_COLUMN_WIDTH_PX}
        >
          {selectionMode === 'multiple'
            ? <Checkbox slot="selection" />
            : <span className="pd-table-visually-hidden">{selectionColumnLabel}</span>}
        </AriaColumn>
      )}
      {columns !== undefined
        ? (
          <Collection items={columns} dependencies={dependencies}>
            {children as (item: T) => ReactElement}
          </Collection>
        )
        : (children as ReactNode)}
    </AriaTableHeader>
  )
}

export interface TableColumnProps extends Omit<AriaColumnProps, 'children'> {
  align?: TableCellAlign
  resizable?: boolean
  icons?: TableSortIcons
  children?: ReactNode | AriaColumnProps['children']
}

export function TableColumn({
  align = 'start',
  resizable = false,
  icons,
  className,
  children,
  ...props
}: TableColumnProps) {
  return (
    <AriaColumn
      {...dataAttrs({ align: align !== 'start' ? align : undefined })}
      className={pdClass(className, 'pd-table-column')}
      {...props}
    >
      {(renderProps) => (
        <>
          <span className="pd-table-column-content">
            <span className="pd-table-column-label">
              {typeof children === 'function' ? children(renderProps) : children}
            </span>
            {renderProps.allowsSorting && (
              renderProps.sortDirection === 'ascending'
                ? renderIcon(icons?.sortAsc, 'chevronUp', 'pd-table-sort-icon', { 'data-active': '' })
                : renderProps.sortDirection === 'descending'
                  ? renderIcon(icons?.sortDesc, 'chevronDown', 'pd-table-sort-icon', { 'data-active': '' })
                  : renderIcon(icons?.sort, 'sort', 'pd-table-sort-icon')
            )}
          </span>
          {resizable && <TableColumnResizer />}
        </>
      )}
    </AriaColumn>
  )
}

export interface TableBodyProps<T extends object = object> extends AriaTableBodyProps<T> {}

export function TableBody<T extends object = object>({
  className,
  children,
  ...props
}: TableBodyProps<T>) {
  return (
    <AriaTableBody
      className={pdClass(className, 'pd-table-body')}
      {...props}
    >
      {children}
    </AriaTableBody>
  )
}

export interface TableRowProps<T extends object = object, V = unknown>
  extends Omit<AriaRowProps<T>, 'value'>,
  DisableableProps {
  value?: V
  showSelectionCell?: boolean
}

export function TableRow<T extends object = object, V = unknown>({
  columns,
  dependencies,
  value,
  showSelectionCell = true,
  className,
  children,
  ...props
}: TableRowProps<T, V>) {
  const ariaProps = resolveDisableableProps(props)
  const { selectionBehavior } = useTableOptions()
  const hasSelectionCell = showSelectionCell && selectionBehavior === 'toggle'
  const collectionDependencies = [value, ...(dependencies ?? [])]

  return (
    <AriaRow
      className={(renderProps) => {
        const rowNode = renderProps.id !== undefined
          ? renderProps.state.collection.getItem(renderProps.id)
          : null
        const isEvenRow = rowNode != null && rowNode.index % 2 === 1
        const userClass = typeof className === 'function' ? className(renderProps) : className
        return clsx('pd-table-row', isEvenRow && 'pd-table-row-even', userClass)
      }}
      dependencies={dependencies}
      value={value as T | undefined}
      {...ariaProps}
    >
      {hasSelectionCell && (
        <AriaCell className="pd-table-cell pd-table-selection-cell">
          <Checkbox slot="selection" />
        </AriaCell>
      )}
      {columns !== undefined
        ? (
          <Collection
            items={columns}
            dependencies={collectionDependencies}
            idScope={ariaProps.id}
          >
            {children as (item: T) => ReactElement}
          </Collection>
        )
        : (children as ReactNode)}
    </AriaRow>
  )
}

export interface TableCellProps extends AriaCellProps {
  align?: TableCellAlign
  truncate?: boolean
}

export function TableCell({
  align = 'start',
  truncate = false,
  className,
  children,
  ...props
}: TableCellProps) {
  return (
    <AriaCell
      {...dataAttrs({
        align: align !== 'start' ? align : undefined,
        truncate
      })}
      className={pdClass(className, 'pd-table-cell')}
      {...props}
    >
      {children}
    </AriaCell>
  )
}

export interface TableFooterProps<T extends object = object> extends AriaTableFooterProps<T> {}

export function TableFooter<T extends object = object>({
  className,
  children,
  ...props
}: TableFooterProps<T>) {
  return (
    <AriaTableFooter
      className={clsx('pd-table-footer', className)}
      {...props}
    >
      {children}
    </AriaTableFooter>
  )
}

export interface TableLoadMoreItemProps extends AriaTableLoadMoreItemProps {}

export function TableLoadMoreItem({
  className,
  children,
  ...props
}: TableLoadMoreItemProps) {
  return (
    <AriaTableLoadMoreItem
      className={clsx('pd-table-load-more', className)}
      {...props}
    >
      {children}
    </AriaTableLoadMoreItem>
  )
}

export interface TableProps<T extends object = object> extends AriaTableProps {
  size?: TableSize
  striped?: boolean
  bordered?: boolean
  stickyHeader?: boolean
  virtual?: TableVirtualProp
  resizable?: boolean
  columns?: ReadonlyArray<TableColumnDef<T>>
  items?: Iterable<T>
  data?: Iterable<T>
  getRowId?: (item: T, index: number) => Key
  getRowDisabled?: (item: T) => boolean
  renderEmptyState?: TableBodyProps<T>['renderEmptyState']
  selectionColumnLabel?: string
  icons?: TableSortIcons
}

export function Table<T extends object = object>({
  size = 'md',
  striped = false,
  bordered = false,
  stickyHeader = false,
  virtual = false,
  resizable = false,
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
  children,
  ...props
}: TableProps<T>) {
  const { isVirtualized: isAncestorVirtualized } = useContext(CollectionRendererContext)
  const isInsideResizableContainer = useContext(ResizableContainerContext)
  const isVirtual = Boolean(virtual)
  const hasResizableColumns = resizable || Boolean(columns?.some((column) => column.resizable))
  const virtualConfig = typeof virtual === 'object' ? virtual : undefined
  const virtualHeight = virtualConfig?.height
  const shouldObserveItemSize = virtualConfig?.shouldObserveItemSize

  const virtualLayoutOptions = useMemo<TableLayoutProps | undefined>(() => {
    if (!isVirtual) return undefined
    const defaults = VIRTUAL_DENSITY_DEFAULTS[size]
    if (!virtualConfig) {
      return {
        rowHeight: defaults.rowHeight,
        headingHeight: defaults.headingHeight
      }
    }
    const { height: _height, shouldObserveItemSize: _observe, ...layoutRest } = virtualConfig
    const hasCustomRowHeight = layoutRest.rowHeight !== undefined || layoutRest.estimatedRowHeight !== undefined
    const hasCustomHeadingHeight = layoutRest.headingHeight !== undefined || layoutRest.estimatedHeadingHeight !== undefined
    return {
      ...(hasCustomRowHeight ? {} : { rowHeight: defaults.rowHeight }),
      ...(hasCustomHeadingHeight ? {} : { headingHeight: defaults.headingHeight }),
      ...layoutRest
    }
  }, [isVirtual, size, virtualConfig])

  const resolvedStyle = useMemo<AriaTableProps['style']>(() => {
    if (virtualHeight === undefined) return style
    const heightCss = typeof virtualHeight === 'number' ? `${virtualHeight}px` : virtualHeight
    const heightVar = { '--pd-component-table-virtual-height': heightCss } as CSSProperties
    if (typeof style === 'function') {
      return (renderProps) => ({
        ...heightVar,
        ...style(renderProps)
      })
    }
    return {
      ...heightVar,
      ...style
    }
  }, [style, virtualHeight])

  const resolvedItems = items ?? data
  const normalizedRows = useMemo(() => {
    if (!columns || !resolvedItems) return []
    return Array.from(resolvedItems).map((item, index) => ({
      key: resolveRowKey(item, index, getRowId),
      item
    }))
  }, [columns, resolvedItems, getRowId])

  const tableContent = children ?? (
    columns
      ? (
        <>
          <TableHeader
            columns={columns}
            dependencies={[resizable, icons]}
            selectionColumnLabel={selectionColumnLabel}
          >
            {(column) => (
              <TableColumn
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
          <TableBody
            items={normalizedRows}
            dependencies={[getRowDisabled]}
            renderEmptyState={renderEmptyState}
          >
            {({ key, item }) => (
              <TableRow
                id={key}
                value={item}
                columns={columns}
                isDisabled={getRowDisabled?.(item)}
              >
                {(column) => (
                  <TableCell align={column.align} truncate={column.truncate}>
                    {resolveCellValue(item, column)}
                  </TableCell>
                )}
              </TableRow>
            )}
          </TableBody>
        </>
      )
      : null
  )

  let tableElement = (
    <AriaTable
      {...dataAttrs({
        size,
        striped,
        bordered,
        'sticky-header': stickyHeader,
        virtual: isVirtual || Boolean(isAncestorVirtualized)
      })}
      className={pdClass(className, 'pd-table')}
      style={resolvedStyle}
      {...props}
    >
      {tableContent}
    </AriaTable>
  )

  if (isVirtual && !isAncestorVirtualized) {
    tableElement = (
      <Virtualizer
        layout="table"
        layoutOptions={virtualLayoutOptions}
        shouldObserveItemSize={shouldObserveItemSize}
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

export {
  TableColumnResizeStateContext,
  TableContext,
  TableStateContext,
  useTableOptions
} from 'react-aria-components'

export default Table
