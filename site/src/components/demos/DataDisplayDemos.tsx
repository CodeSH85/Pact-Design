import { useMemo, useState } from 'react'
import {
  Button,
  ListBox,
  ListBoxItem,
  Pagination,
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
  Virtualizer,
  type TableColumnDef,
  type TableProps
} from '@pact-design/react'
import { StatusPill } from '../ui/StatusPill'

type SortDescriptor = NonNullable<TableProps['sortDescriptor']>
type Selection = Parameters<NonNullable<TableProps['onSelectionChange']>>[0]
type Key = TableColumnDef['id']

interface ServiceRecord {
  id: string
  name: string
  region: string
  latencyMs: number
  status: 'Active' | 'Degraded' | 'Paused'
}

const SAMPLE_SERVICES: ServiceRecord[] = [
  { id: 'svc-1', name: 'Auth Gateway', region: 'us-east-1', latencyMs: 18, status: 'Active' },
  { id: 'svc-2', name: 'Billing Worker', region: 'eu-west-1', latencyMs: 42, status: 'Active' },
  { id: 'svc-3', name: 'Search Indexer', region: 'ap-northeast-1', latencyMs: 115, status: 'Degraded' },
  { id: 'svc-4', name: 'Webhook Relay', region: 'us-west-2', latencyMs: 27, status: 'Active' },
  { id: 'svc-5', name: 'Archive Sync', region: 'eu-central-1', latencyMs: 64, status: 'Paused' }
]

const STATUS_TONE: Record<ServiceRecord['status'], 'success' | 'warning' | 'default'> = {
  Active: 'success',
  Degraded: 'warning',
  Paused: 'default'
}

function generateRecords(count: number): ServiceRecord[] {
  const prefixes = ['API', 'Auth', 'Billing', 'Cache', 'Edge', 'Event', 'Metrics', 'Queue', 'Search', 'Storage']
  const regions = ['us-east-1', 'us-west-2', 'eu-west-1', 'eu-central-1', 'ap-northeast-1']
  const statuses: ServiceRecord['status'][] = ['Active', 'Active', 'Active', 'Degraded', 'Paused']

  return Array.from({ length: count }, (_, index) => {
    const id = `REC-${String(index + 1).padStart(4, '0')}`
    return {
      id,
      name: `${prefixes[index % prefixes.length]} Node ${index + 1}`,
      region: regions[index % regions.length],
      latencyMs: 12 + ((index * 17) % 140),
      status: statuses[index % statuses.length]
    }
  })
}

export function TableSortableDemo() {
  const [sortDescriptor, setSortDescriptor] = useState<SortDescriptor>({
    column: 'latencyMs',
    direction: 'ascending'
  })
  const [selectedKeys, setSelectedKeys] = useState<Selection>(new Set(['svc-1']))

  const sortedItems = useMemo(() => {
    const items = [...SAMPLE_SERVICES]
    const col = sortDescriptor.column as keyof ServiceRecord | undefined
    if (!col) return items

    items.sort((a, b) => {
      const first = a[col]
      const second = b[col]
      const cmp = typeof first === 'number' && typeof second === 'number'
        ? first - second
        : String(first).localeCompare(String(second))
      return sortDescriptor.direction === 'descending' ? -cmp : cmp
    })
    return items
  }, [sortDescriptor])

  const selectedLabel = selectedKeys === 'all'
    ? `All (${SAMPLE_SERVICES.length})`
    : `${selectedKeys.size} selected`

  return (
    <div className="flex flex-col gap-xs w-full">
      <div className="flex flex-wrap items-center justify-between gap-xs text-caption-sm text-fg-subtle">
        <span>Click a sortable column header to toggle order.</span>
        <span className="tabular-nums">{selectedLabel}</span>
      </div>
      <Table
        aria-label="Sortable service table"
        bordered
        selectionMode="multiple"
        selectedKeys={selectedKeys}
        onSelectionChange={setSelectedKeys}
        sortDescriptor={sortDescriptor}
        onSortChange={setSortDescriptor}
      >
        <TableHeader>
          <TableColumn id="name" isRowHeader allowsSorting>Service</TableColumn>
          <TableColumn id="region" allowsSorting>Region</TableColumn>
          <TableColumn id="latencyMs" align="end" allowsSorting>Latency</TableColumn>
          <TableColumn id="status" allowsSorting>Status</TableColumn>
        </TableHeader>
        <TableBody items={sortedItems}>
          {(item) => (
            <TableRow id={item.id}>
              <TableCell>{item.name}</TableCell>
              <TableCell>{item.region}</TableCell>
              <TableCell align="end">
                <span className="tabular-nums">{item.latencyMs} ms</span>
              </TableCell>
              <TableCell>
                <StatusPill size="xs" tone={STATUS_TONE[item.status]}>{item.status}</StatusPill>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )
}

export function TableResizableDemo() {
  const columns: TableColumnDef<ServiceRecord>[] = useMemo(() => [
    { id: 'name', header: 'Service', isRowHeader: true, defaultWidth: '38%', minWidth: 120 },
    { id: 'region', header: 'Region', defaultWidth: '24%', minWidth: 100 },
    {
      id: 'latencyMs',
      header: 'Latency',
      align: 'end',
      defaultWidth: '18%',
      minWidth: 84,
      renderCell: (item) => <span className="tabular-nums">{item.latencyMs} ms</span>
    },
    {
      id: 'status',
      header: 'Status',
      defaultWidth: '20%',
      minWidth: 96,
      renderCell: (item) => <StatusPill size="xs" tone={STATUS_TONE[item.status]}>{item.status}</StatusPill>
    }
  ], [])

  return (
    <Table
      aria-label="Resizable service table"
      resizable
      bordered
      columns={columns}
      items={SAMPLE_SERVICES}
    />
  )
}

export function TableVirtualDemo() {
  const rows = useMemo(() => generateRecords(500), [])
  const columns: TableColumnDef<ServiceRecord>[] = useMemo(() => [
    { id: 'id', header: 'ID', isRowHeader: true, width: 112 },
    { id: 'name', header: 'Service' },
    { id: 'region', header: 'Region', width: 140 },
    {
      id: 'latencyMs',
      header: 'Latency',
      align: 'end',
      width: 104,
      renderCell: (item) => <span className="tabular-nums">{item.latencyMs} ms</span>
    },
    {
      id: 'status',
      header: 'Status',
      width: 112,
      renderCell: (item) => <StatusPill size="xs" tone={STATUS_TONE[item.status]}>{item.status}</StatusPill>
    }
  ], [])

  return (
    <div className="flex flex-col gap-xs w-full">
      <div className="flex flex-wrap items-center justify-between gap-xs text-caption-sm text-fg-subtle">
        <span>Virtualized table rendering 500 rows on demand</span>
        <span className="tabular-nums">500 rows</span>
      </div>
      <Table
        aria-label="Virtualized service records"
        bordered
        striped
        virtual={{ height: 280 }}
        columns={columns}
        items={rows}
      />
    </div>
  )
}

export function TablePaginatedDemo() {
  const pageSize = 6
  const allRows = useMemo(() => generateRecords(42), [])
  const [page, setPage] = useState(1)
  const totalPages = Math.ceil(allRows.length / pageSize)

  const pageRows = useMemo(() => {
    const start = (page - 1) * pageSize
    return allRows.slice(start, start + pageSize)
  }, [allRows, page])

  const columns: TableColumnDef<ServiceRecord>[] = useMemo(() => [
    { id: 'id', header: 'ID', isRowHeader: true },
    { id: 'name', header: 'Service' },
    { id: 'region', header: 'Region' },
    {
      id: 'latencyMs',
      header: 'Latency',
      align: 'end',
      renderCell: (item) => <span className="tabular-nums">{item.latencyMs} ms</span>
    },
    {
      id: 'status',
      header: 'Status',
      renderCell: (item) => <StatusPill size="xs" tone={STATUS_TONE[item.status]}>{item.status}</StatusPill>
    }
  ], [])

  const rangeStart = (page - 1) * pageSize + 1
  const rangeEnd = Math.min(page * pageSize, allRows.length)

  return (
    <div className="flex flex-col gap-sm w-full">
      <Table
        aria-label="Paginated service records"
        size="sm"
        bordered
        columns={columns}
        items={pageRows}
      />
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <span className="text-caption-sm text-fg-subtle tabular-nums">
          Showing {rangeStart}–{rangeEnd} of {allRows.length}
        </span>
        <Pagination
          total={totalPages}
          page={page}
          onChange={setPage}
          size="sm"
        />
      </div>
    </div>
  )
}

export function VirtualizerListDemo() {
  const items = useMemo(
    () => Array.from({ length: 1000 }, (_, index) => ({
      id: `item-${index + 1}`,
      label: `Record ${String(index + 1).padStart(4, '0')}`
    })),
    []
  )
  const [selected, setSelected] = useState<Key>('item-1')

  return (
    <div className="flex flex-col gap-xs w-full max-w-80 mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-xs text-caption-sm text-fg-subtle">
        <span>1,000 items</span>
        <span className="tabular-nums">Selected: {String(selected)}</span>
      </div>
      <Virtualizer
        layout="list"
        layoutOptions={{ rowHeight: 32, padding: 4, gap: 2 }}
      >
        <ListBox
          aria-label="Virtualized list"
          surface="bordered"
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={[selected]}
          onSelectionChange={(keys) => {
            if (keys !== 'all') {
              const first = keys.values().next().value
              if (first !== undefined) setSelected(first)
            }
          }}
          items={items}
        >
          {(item) => <ListBoxItem id={item.id}>{item.label}</ListBoxItem>}
        </ListBox>
      </Virtualizer>
    </div>
  )
}

export function VirtualizerTableDemo() {
  const rows = useMemo(() => generateRecords(1000), [])

  return (
    <div className="flex flex-col gap-xs w-full">
      <div className="flex flex-wrap items-center justify-between gap-xs text-caption-sm text-fg-subtle">
        <span>Standalone Virtualizer with TableLayout</span>
        <span className="tabular-nums">1,000 rows</span>
      </div>
      <Virtualizer
        layout="table"
        layoutOptions={{ rowHeight: 40, headingHeight: 36 }}
      >
        <Table
          aria-label="Standalone virtualized table"
          bordered
          style={{ height: 280 }}
        >
          <TableHeader>
            <TableColumn id="id" isRowHeader width={112}>ID</TableColumn>
            <TableColumn id="name">Service</TableColumn>
            <TableColumn id="region" width={140}>Region</TableColumn>
            <TableColumn id="latencyMs" align="end" width={104}>Latency</TableColumn>
          </TableHeader>
          <TableBody items={rows}>
            {(item) => (
              <TableRow id={item.id}>
                <TableCell>{item.id}</TableCell>
                <TableCell>{item.name}</TableCell>
                <TableCell>{item.region}</TableCell>
                <TableCell align="end">
                  <span className="tabular-nums">{item.latencyMs} ms</span>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Virtualizer>
    </div>
  )
}

export function PaginationControlledDemo() {
  const [page, setPage] = useState(4)
  const total = 12

  return (
    <div className="flex flex-col items-center gap-sm max-w-full">
      <div className="max-w-full overflow-x-auto">
        <Pagination
          total={total}
          page={page}
          onChange={setPage}
          showFirstLast
        />
      </div>
      <div className="flex flex-wrap items-center justify-center gap-xs text-caption-sm text-fg-subtle">
        <span className="tabular-nums">Current page: {page} / {total}</span>
        <Button size="xs" variant="subtle" onPress={() => setPage(1)} isDisabled={page === 1}>
          Reset
        </Button>
        <Button size="xs" variant="subtle" onPress={() => setPage(total)} isDisabled={page === total}>
          Jump to Last
        </Button>
      </div>
    </div>
  )
}
