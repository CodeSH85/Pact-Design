import {
  columnResizingFeature,
  columnSizingFeature,
  constructTable,
  createSortedRowModel,
  getInitialTableState,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
  type ColumnDef,
  type ColumnSizingState,
  type RowSelectionState,
  type SortingState
} from '@tanstack/table-core'
import { storeReactivityBindings } from '@tanstack/table-core/store-reactivity-bindings'
import { dataAttrs } from '../../kernel/dom.ts'

export type TableSize = 'sm' | 'md' | 'lg'
export type TableCellAlign = 'start' | 'center' | 'end'
export type TableSelectionMode = 'none' | 'single' | 'multiple'
export type TableSortDirection = 'ascending' | 'descending'

export interface TableSortDescriptor {
  column: string
  direction: TableSortDirection
}

export const TABLE_VIRTUAL_DENSITY_DEFAULTS: Record<TableSize, { rowHeight: number; headingHeight: number }> = {
  sm: { rowHeight: 32, headingHeight: 32 },
  md: { rowHeight: 40, headingHeight: 36 },
  lg: { rowHeight: 48, headingHeight: 40 }
}

export const TABLE_SELECTION_COLUMN_WIDTH_PX = 40

const pactTableFeatures = tableFeatures({
  coreReactivityFeature: storeReactivityBindings(),
  rowSortingFeature,
  rowSelectionFeature,
  columnSizingFeature,
  columnResizingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
    datetime: sortFn_datetime,
    text: sortFn_text
  }
})

export type PactTableFeatures = typeof pactTableFeatures

export interface TableCoreColumnInput<TData extends object = object> {
  id: string
  accessor?: keyof TData | ((row: TData) => unknown)
  allowsSorting?: boolean
  size?: number
  minSize?: number
  maxSize?: number
  resizable?: boolean
}

export function sortDescriptorToTanStack(descriptor?: TableSortDescriptor | null): SortingState {
  if (!descriptor) return []
  return [{ id: descriptor.column, desc: descriptor.direction === 'descending' }]
}

export function tanStackToSortDescriptor(sorting: SortingState): TableSortDescriptor | undefined {
  const first = sorting[0]
  if (!first) return undefined
  return {
    column: first.id,
    direction: first.desc ? 'descending' : 'ascending'
  }
}

export function selectedKeysToRowSelection(keys: readonly string[]): RowSelectionState {
  const state: RowSelectionState = {}
  for (const key of keys) {
    state[key] = true
  }
  return state
}

export function rowSelectionToSelectedKeys(state: RowSelectionState): string[] {
  return Object.keys(state).filter((key) => Boolean(state[key]))
}

export function computeNextTableSort(
  current: TableSortDescriptor | undefined,
  columnId: string
): TableSortDescriptor {
  if (current && current.column === columnId) {
    return {
      column: columnId,
      direction: current.direction === 'ascending' ? 'descending' : 'ascending'
    }
  }
  return {
    column: columnId,
    direction: 'ascending'
  }
}

export function createTanStackTableInstance<TData extends object>(options: {
  data: TData[]
  columns: ReadonlyArray<TableCoreColumnInput<TData>>
  getRowId: (row: TData, index: number) => string
  sorting?: SortingState
  rowSelection?: RowSelectionState
  columnSizing?: ColumnSizingState
  enableRowSelection?: boolean | ((row: TData) => boolean)
  enableMultiRowSelection?: boolean
  manualSorting?: boolean
}) {
  const tanstackColumns: ColumnDef<PactTableFeatures, TData, unknown>[] = options.columns.map((col) => {
    const base = {
      id: col.id,
      enableSorting: Boolean(col.allowsSorting),
      enableResizing: Boolean(col.resizable),
      size: col.size,
      minSize: col.minSize ?? 60,
      maxSize: col.maxSize ?? Number.MAX_SAFE_INTEGER
    }
    if (typeof col.accessor === 'function') {
      return {
        ...base,
        accessorFn: (row: TData) => (col.accessor as (r: TData) => unknown)(row)
      }
    }
    const key = col.accessor !== undefined ? String(col.accessor) : col.id
    return {
      ...base,
      accessorFn: (row: TData) => (row as Record<string, unknown>)[key]
    }
  })

  const initialState = getInitialTableState(pactTableFeatures, {
    sorting: options.sorting ?? [],
    rowSelection: options.rowSelection ?? {},
    columnSizing: options.columnSizing ?? {}
  })

  return constructTable<PactTableFeatures, TData>({
    features: pactTableFeatures,
    data: options.data,
    columns: tanstackColumns,
    getRowId: (row, index) => options.getRowId(row, index),
    enableRowSelection: typeof options.enableRowSelection === 'function'
      ? (row) => (options.enableRowSelection as (r: TData) => boolean)(row.original)
      : (options.enableRowSelection ?? false),
    enableMultiRowSelection: options.enableMultiRowSelection ?? true,
    manualSorting: options.manualSorting ?? false,
    columnResizeMode: 'onChange',
    state: {
      ...initialState,
      sorting: options.sorting ?? initialState.sorting,
      rowSelection: options.rowSelection ?? initialState.rowSelection,
      columnSizing: options.columnSizing ?? initialState.columnSizing
    }
  })
}

export function getTableProps(options: {
  size: TableSize
  striped?: boolean
  bordered?: boolean
  stickyHeader?: boolean
  virtual?: boolean
  ariaLabel?: string
  ariaLabelledBy?: string
  rowCount?: number
  colCount?: number
}) {
  return {
    role: 'grid' as const,
    'aria-label': options.ariaLabel,
    'aria-labelledby': options.ariaLabelledBy,
    'aria-rowcount': options.rowCount,
    'aria-colcount': options.colCount,
    ...dataAttrs({
      size: options.size,
      striped: options.striped ? true : undefined,
      bordered: options.bordered ? true : undefined,
      'sticky-header': options.stickyHeader ? true : undefined,
      virtual: options.virtual ? true : undefined
    })
  }
}

export function getTableColumnProps(options: {
  align?: TableCellAlign
  allowsSorting?: boolean
  sortDirection?: TableSortDirection
  colIndex?: number
}) {
  return {
    role: 'columnheader' as const,
    'aria-sort': options.allowsSorting
      ? (options.sortDirection ?? ('none' as const))
      : undefined,
    'aria-colindex': options.colIndex,
    ...dataAttrs({
      align: options.align && options.align !== 'start' ? options.align : undefined,
      'allows-sorting': options.allowsSorting ? true : undefined,
      'sort-direction': options.sortDirection
    })
  }
}

export function getTableRowProps(options: {
  selected?: boolean
  disabled?: boolean
  even?: boolean
  rowIndex?: number
}) {
  return {
    role: 'row' as const,
    'aria-selected': options.selected !== undefined ? (options.selected ? ('true' as const) : ('false' as const)) : undefined,
    'aria-disabled': options.disabled ? ('true' as const) : undefined,
    'aria-rowindex': options.rowIndex,
    ...dataAttrs({
      disabled: options.disabled ? 'true' : undefined,
      even: options.even ? true : undefined
    })
  }
}

export function getTableCellProps(options: {
  align?: TableCellAlign
  truncate?: boolean
  isRowHeader?: boolean
  colIndex?: number
}) {
  return {
    role: options.isRowHeader ? ('rowheader' as const) : ('gridcell' as const),
    'aria-colindex': options.colIndex,
    ...dataAttrs({
      align: options.align && options.align !== 'start' ? options.align : undefined,
      truncate: options.truncate ? true : undefined
    })
  }
}

export function getTableResizerProps(options: {
  resizing: boolean
  columnLabel: string
  width: number
  minWidth: number
  maxWidth: number
}) {
  return {
    role: 'separator' as const,
    tabIndex: 0,
    'aria-orientation': 'vertical' as const,
    'aria-label': `Resize ${options.columnLabel} column`,
    'aria-valuenow': Math.round(options.width),
    'aria-valuemin': Math.round(options.minWidth),
    'aria-valuemax': Number.isFinite(options.maxWidth) ? Math.round(options.maxWidth) : undefined,
    ...dataAttrs({
      resizing: options.resizing ? true : undefined
    })
  }
}
