import { useMemo, useState } from 'react'
import {
  Alert,
  Badge,
  Breadcrumb,
  BreadcrumbLink,
  Breadcrumbs,
  Button,
  Checkbox,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  Pagination,
  Panel,
  PanelBody,
  PanelFooter,
  PanelGroup,
  PanelHeader,
  PanelResizeHandle,
  SearchField,
  Select,
  SelectItem,
  Separator,
  Sheet,
  Switch,
  Tab,
  TabList,
  TabPanel,
  Table,
  Tabs,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  TooltipTrigger,
  Tree,
  TreeItem,
  TreeItemContent,
  toast,
  useBreakpoint,
  type TableColumnDef,
  type TableProps
} from '@pact-design/react'
import {
  RiAddLine,
  RiCpuLine,
  RiDownloadLine,
  RiFileList2Line,
  RiFilterOffLine,
  RiFolderOpenLine,
  RiLayoutLeftLine,
  RiLayoutRightLine,
  RiLockLine,
  RiRefreshLine,
  RiShieldCheckLine,
  RiSwapLine
} from '@remixicon/react'
import { AddPartModal } from './AddPartModal'
import { LifecycleSummary, PartTrendChart, SubsystemCostChart } from './BomCharts'
import { StatusDot, StatusText, toneTextClass } from './BomStatus'
import { BomInspectorPanel } from './BomInspectorPanel'
import {
  BOM_REVISIONS,
  INITIAL_BOM_PARTS,
  INITIAL_COMPLIANCE_RULES,
  LIFECYCLE_LABEL,
  LIFECYCLE_TONE,
  RISK_TONE,
  SUBSYSTEM_MAP,
  SUBSYSTEM_NODES,
  formatUsd,
  getVolumeDiscount,
  type AlternatePart,
  type BomPart,
  type BomRevisionId,
  type ComplianceRuleItem,
  type KpiFilterId,
  type LifecycleStatus,
  type RiskLevel,
  type SubsystemId
} from './bom-data'

type SortDescriptor = NonNullable<TableProps['sortDescriptor']>

const PAGE_SIZE = 10
const SUBSYSTEM_IDS = new Set<string>(['all', ...SUBSYSTEM_NODES.map((n) => n.id)])

export function BomDashboard() {
  const isDesktopWorkbench = useBreakpoint('lg')
  const isWideInspector = useBreakpoint('xl')
  const [parts, setParts] = useState<BomPart[]>(INITIAL_BOM_PARTS)
  const [revisionId, setRevisionId] = useState<BomRevisionId>('rev-2.4')
  const [subsystem, setSubsystem] = useState<SubsystemId>('all')
  const [treeSelectedId, setTreeSelectedId] = useState<string>('all')
  const [kpiFilter, setKpiFilter] = useState<KpiFilterId>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [lifecycleFilter, setLifecycleFilter] = useState<'all' | LifecycleStatus>('all')
  const [riskFilter, setRiskFilter] = useState<'all' | RiskLevel>('all')
  const [issuesOnly, setIssuesOnly] = useState(false)
  const [tableDensity, setTableDensity] = useState<'sm' | 'md'>('sm')
  const [batchQty, setBatchQty] = useState<number>(500)
  const [page, setPage] = useState(1)
  const [sortDescriptor, setSortDescriptor] = useState<SortDescriptor>({
    column: 'riskScore',
    direction: 'descending'
  })
  const [selectedPartId, setSelectedPartId] = useState<string>('p-05')
  const [bottomTab, setBottomTab] = useState<'analytics' | 'alternates' | 'compliance'>('analytics')
  const [workbenchLayout, setWorkbenchLayout] = useState<number[]>(() => (isWideInspector ? [20, 56, 24] : [20, 80]))
  const [lastTreeSize, setLastTreeSize] = useState(20)
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false)
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [lastSyncedAt, setLastSyncedAt] = useState('14:28:12')
  const [complianceSignOff, setComplianceSignOff] = useState<Record<string, boolean>>({
    'cmp-1': true,
    'cmp-2': false,
    'cmp-3': false,
    'cmp-4': true
  })

  const revision = BOM_REVISIONS.find((r) => r.id === revisionId) ?? BOM_REVISIONS[0]
  const volumeDiscount = getVolumeDiscount(batchQty)
  const effectivePriceFactor = revision.priceMultiplier * volumeDiscount

  // Derived telemetry metrics
  const metrics = useMemo(() => {
    const totalItems = parts.length
    const totalPlacementQty = parts.reduce((sum, p) => sum + p.qty, 0)
    const highRiskCount = parts.filter((p) => p.risk === 'high').length
    const eolCount = parts.filter((p) => p.lifecycle === 'eol' || p.lifecycle === 'obsolete').length
    const lowStockCount = parts.filter((p) => p.stock < 500).length
    const unmatchedCount = parts.filter((p) => !p.matched).length
    const boardUnitCost = parts.reduce((sum, p) => sum + p.unitPrice * p.qty * effectivePriceFactor, 0)

    return {
      totalItems,
      totalPlacementQty,
      highRiskCount,
      eolCount,
      lowStockCount,
      unmatchedCount,
      boardUnitCost
    }
  }, [parts, effectivePriceFactor])

  // Subsystem parts grouping & risk alert counts for Left BOM Tree
  const subsystemGroups = useMemo(() => {
    const map: Record<Exclude<SubsystemId, 'all'>, { items: BomPart[]; alertCount: number }> = {
      psu: { items: [], alertCount: 0 },
      mcu: { items: [], alertCount: 0 },
      afe: { items: [], alertCount: 0 },
      io: { items: [], alertCount: 0 },
      mech: { items: [], alertCount: 0 }
    }
    for (const part of parts) {
      map[part.subsystem].items.push(part)
      if (part.risk === 'high' || part.lifecycle === 'eol' || part.lifecycle === 'obsolete' || !part.matched) {
        map[part.subsystem].alertCount += 1
      }
    }
    return map
  }, [parts])

  // Filtered & sorted rows
  const filteredParts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return parts.filter((part) => {
      if (subsystem !== 'all' && part.subsystem !== subsystem) return false
      if (kpiFilter === 'risk' && part.risk !== 'high') return false
      if (kpiFilter === 'eol' && part.lifecycle !== 'eol' && part.lifecycle !== 'obsolete') return false
      if (kpiFilter === 'low-stock' && part.stock >= 500) return false
      if (kpiFilter === 'unmatched' && part.matched) return false
      if (lifecycleFilter !== 'all' && part.lifecycle !== lifecycleFilter) return false
      if (riskFilter !== 'all' && part.risk !== riskFilter) return false
      if (issuesOnly && part.risk === 'low' && part.lifecycle === 'active' && part.matched && part.stock >= 500) {
        return false
      }
      if (q) {
        const haystack = `${part.refDes} ${part.mpn} ${part.manufacturer} ${part.valueSpec} ${part.category} ${part.description}`.toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })
  }, [parts, subsystem, kpiFilter, searchQuery, lifecycleFilter, riskFilter, issuesOnly])

  const sortedParts = useMemo(() => {
    const copy = [...filteredParts]
    const col = sortDescriptor.column as keyof BomPart | undefined
    if (!col) return copy
    copy.sort((a, b) => {
      const first = a[col]
      const second = b[col]
      const cmp = typeof first === 'number' && typeof second === 'number'
        ? first - second
        : String(first ?? '').localeCompare(String(second ?? ''))
      return sortDescriptor.direction === 'descending' ? -cmp : cmp
    })
    return copy
  }, [filteredParts, sortDescriptor])

  const totalPages = Math.max(1, Math.ceil(sortedParts.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return sortedParts.slice(start, start + PAGE_SIZE)
  }, [sortedParts, safePage])

  const filteredSubtotalCost = useMemo(
    () => filteredParts.reduce((sum, p) => sum + p.unitPrice * p.qty * effectivePriceFactor, 0),
    [filteredParts, effectivePriceFactor]
  )

  const selectedPart = useMemo(
    () => parts.find((p) => p.id === selectedPartId) ?? parts[0] ?? null,
    [parts, selectedPartId]
  )

  // Dynamic compliance checks reacting to live BOM substitutions
  const complianceRules = useMemo<ComplianceRuleItem[]>(() => {
    const missingRoHS = parts.filter((p) => !p.rohs).map((p) => p.refDes)
    const missingReach = parts.filter((p) => !p.reach).map((p) => p.refDes)
    const obsoleteOrEol = parts
      .filter((p) => p.lifecycle === 'obsolete' || p.lifecycle === 'eol')
      .map((p) => p.refDes)

    return INITIAL_COMPLIANCE_RULES.map((rule) => {
      if (rule.id === 'cmp-1') {
        const pass = missingRoHS.length === 0
        return {
          ...rule,
          status: pass ? 'pass' : 'fail',
          affectedRefDes: missingRoHS,
          detail: pass
            ? `${parts.length} 項料件都有 RoHS 聲明。`
            : `${missingRoHS.length} 項料件缺少 RoHS 聲明。`,
          verified: complianceSignOff[rule.id] ?? pass
        }
      }
      if (rule.id === 'cmp-2') {
        const pass = missingReach.length === 0
        return {
          ...rule,
          status: pass ? 'pass' : 'warning',
          affectedRefDes: missingReach,
          detail: pass
            ? '所有料件都有 REACH 聲明。'
            : `${missingReach.length} 項料件缺少 REACH 聲明。`,
          verified: complianceSignOff[rule.id] ?? pass
        }
      }
      if (rule.id === 'cmp-3') {
        const pass = obsoleteOrEol.length === 0
        return {
          ...rule,
          status: pass ? 'pass' : 'fail',
          affectedRefDes: obsoleteOrEol,
          detail: pass
            ? '沒有停產或即將停產的料件。'
            : `${obsoleteOrEol.length} 項料件停產或即將停產，需在量產前替換。`,
          verified: complianceSignOff[rule.id] ?? pass
        }
      }
      return {
        ...rule,
        verified: complianceSignOff[rule.id] ?? rule.verified
      }
    })
  }, [parts, complianceSignOff])

  const hasActiveFilters =
    subsystem !== 'all' ||
    kpiFilter !== 'all' ||
    searchQuery.trim() !== '' ||
    lifecycleFilter !== 'all' ||
    riskFilter !== 'all' ||
    issuesOnly

  const resetFilters = () => {
    setSubsystem('all')
    setTreeSelectedId('all')
    setKpiFilter('all')
    setSearchQuery('')
    setLifecycleFilter('all')
    setRiskFilter('all')
    setIssuesOnly(false)
    setPage(1)
  }

  const handleScanSupplyChain = () => {
    const now = new Date()
    const hh = String(now.getHours()).padStart(2, '0')
    const mm = String(now.getMinutes()).padStart(2, '0')
    const ss = String(now.getSeconds()).padStart(2, '0')
    setLastSyncedAt(`${hh}:${mm}:${ss}`)
    toast.success('已同步', `${parts.length} 項料件的庫存與生命週期已更新。`)
  }

  const handleSubstituteAlternate = (targetPart: BomPart, alt: AlternatePart) => {
    if (targetPart.locked) {
      toast.warning('料號已鎖定', `${targetPart.refDes} 已鎖定，請先解除鎖定再替換。`)
      return
    }

    setParts((prev) =>
      prev.map((item) => {
        if (item.id !== targetPart.id) return item
        const oldAsAlt: AlternatePart = {
          id: `alt-prev-${Date.now()}`,
          mpn: item.mpn,
          manufacturer: item.manufacturer,
          description: `原料件：${item.description}`,
          compatibility: alt.compatibility,
          lifecycle: item.lifecycle,
          risk: item.risk,
          riskScore: item.riskScore,
          stock: item.stock,
          unitPrice: item.unitPrice,
          leadTimeWeeks: item.leadTimeWeeks,
          rohs: item.rohs,
          reach: item.reach
        }
        return {
          ...item,
          mpn: alt.mpn,
          manufacturer: alt.manufacturer,
          description: alt.description,
          lifecycle: alt.lifecycle,
          risk: alt.risk,
          riskScore: alt.riskScore,
          stock: alt.stock,
          unitPrice: alt.unitPrice,
          leadTimeWeeks: alt.leadTimeWeeks,
          rohs: alt.rohs,
          reach: alt.reach,
          matched: true,
          note: `替換自 ${item.mpn}。`,
          trend: item.trend.map((pt, idx) => ({
            ...pt,
            unitPrice: Number((alt.unitPrice * (1.02 - idx * 0.002)).toFixed(4)),
            availability: alt.risk === 'low' ? 4.8 : 3.8,
            leadTimeWeeks: alt.leadTimeWeeks
          })),
          quotes: [
            { vendor: 'DigiKey', stock: Math.round(alt.stock * 0.55), unitPrice: alt.unitPrice, moq: item.moq, leadTimeWeeks: alt.leadTimeWeeks },
            { vendor: 'Mouser', stock: Math.round(alt.stock * 0.45), unitPrice: Number((alt.unitPrice * 1.03).toFixed(3)), moq: item.moq, leadTimeWeeks: alt.leadTimeWeeks }
          ],
          alternates: [
            ...item.alternates.filter((candidate) => candidate.id !== alt.id),
            oldAsAlt
          ]
        }
      })
    )

    toast.success('已替換', `${targetPart.refDes}：${targetPart.mpn} → ${alt.mpn}`)
  }

  const handleToggleLock = (partId: string) => {
    setParts((prev) =>
      prev.map((item) => {
        if (item.id !== partId) return item
        const nextLocked = !item.locked
        toast.info(
          nextLocked ? '已鎖定' : '已解除鎖定',
          `${item.refDes} · ${item.mpn}`
        )
        return { ...item, locked: nextLocked }
      })
    )
  }

  const handleUpdateNote = (partId: string, note: string) => {
    setParts((prev) => prev.map((item) => (item.id === partId ? { ...item, note } : item)))
  }

  const handleAddPart = (newPart: BomPart) => {
    setParts((prev) => [newPart, ...prev])
    setSelectedPartId(newPart.id)
    setTreeSelectedId(newPart.id)
    setPage(1)
  }

  const handleTreeSelection = (key: string) => {
    setTreeSelectedId(key)
    if (SUBSYSTEM_IDS.has(key)) {
      setSubsystem(key as SubsystemId)
      setPage(1)
      return
    }
    const targetPart = parts.find((p) => p.id === key)
    if (targetPart) {
      setSubsystem(targetPart.subsystem)
      setSelectedPartId(targetPart.id)
      setPage(1)
    }
  }

  const mainColumns: TableColumnDef<BomPart>[] = useMemo(() => [
    {
      id: 'refDes',
      header: '位號',
      allowsSorting: true,
      renderCell: (row) => (
        <span className="text-mono-xs text-fg font-medium whitespace-nowrap">{row.refDes}</span>
      )
    },
    {
      id: 'mpn',
      header: '料號',
      isRowHeader: true,
      allowsSorting: true,
      renderCell: (row) => (
        <div className="flex flex-col gap-3xs min-w-[11rem] max-w-[15rem]">
          <div className="flex items-center gap-2xs">
            <span className="text-mono-xs text-fg font-medium truncate">{row.mpn}</span>
            {row.locked && (
              <RiLockLine className="w-icon-xs h-icon-xs text-fg-subtle shrink-0" aria-label="已鎖定" />
            )}
            {!row.matched && (
              <span className="text-caption-sm text-fg-info shrink-0">未配對</span>
            )}
          </div>
          <span className="text-caption-sm text-fg-subtle truncate">{row.valueSpec}</span>
        </div>
      )
    },
    {
      id: 'manufacturer',
      header: '製造商',
      allowsSorting: true,
      renderCell: (row) => (
        <span className="text-caption-md text-fg-muted whitespace-nowrap">{row.manufacturer}</span>
      )
    },
    {
      id: 'qty',
      header: '用量',
      align: 'end',
      allowsSorting: true,
      renderCell: (row) => (
        <span className="text-mono-xs text-fg tabular-nums">{row.qty}</span>
      )
    },
    {
      id: 'lifecycle',
      header: '生命週期',
      allowsSorting: true,
      renderCell: (row) => (
        <StatusText tone={LIFECYCLE_TONE[row.lifecycle]}>{LIFECYCLE_LABEL[row.lifecycle]}</StatusText>
      )
    },
    {
      id: 'riskScore',
      header: '風險',
      align: 'end',
      allowsSorting: true,
      renderCell: (row) => (
        <span className={`text-mono-xs tabular-nums ${row.risk === 'low' ? 'text-fg-subtle' : toneTextClass(RISK_TONE[row.risk])}`}>
          {row.riskScore}
        </span>
      )
    },
    {
      id: 'stock',
      header: '庫存',
      align: 'end',
      allowsSorting: true,
      renderCell: (row) => (
        <span className={`text-mono-xs tabular-nums ${row.stock === 0 ? 'text-fg-danger font-medium' : row.stock < 500 ? 'text-fg-warning font-medium' : 'text-fg'}`}>
          {row.stock.toLocaleString()}
        </span>
      )
    },
    {
      id: 'unitPrice',
      header: '單價',
      align: 'end',
      allowsSorting: true,
      renderCell: (row) => {
        const price = row.unitPrice * effectivePriceFactor
        return (
          <span className="text-mono-xs text-fg tabular-nums whitespace-nowrap">
            {formatUsd(price, price < 1 ? 3 : 2)}
          </span>
        )
      }
    }
  ], [effectivePriceFactor])

  const alternateColumns: TableColumnDef<AlternatePart>[] = useMemo(() => [
    {
      id: 'mpn',
      header: '料號',
      isRowHeader: true,
      renderCell: (alt) => (
        <div className="flex flex-col gap-3xs min-w-[10rem]">
          <span className="text-mono-xs text-fg font-medium">{alt.mpn}</span>
          <span className="text-caption-sm text-fg-subtle">{alt.manufacturer}</span>
        </div>
      )
    },
    {
      id: 'compatibility',
      header: '相容性',
      renderCell: (alt) => (
        <span className="text-caption-md text-fg-muted whitespace-nowrap">{alt.compatibility}</span>
      )
    },
    {
      id: 'lifecycle',
      header: '生命週期',
      renderCell: (alt) => (
        <StatusText tone={LIFECYCLE_TONE[alt.lifecycle]}>{LIFECYCLE_LABEL[alt.lifecycle]}</StatusText>
      )
    },
    {
      id: 'stock',
      header: '庫存 / 交期',
      align: 'end',
      renderCell: (alt) => (
        <span className="text-mono-xs text-fg tabular-nums whitespace-nowrap">
          {alt.stock.toLocaleString()} · {alt.leadTimeWeeks} 週
        </span>
      )
    },
    {
      id: 'unitPrice',
      header: '單價',
      align: 'end',
      renderCell: (alt) => {
        const currentPrice = (selectedPart?.unitPrice ?? alt.unitPrice) * effectivePriceFactor
        const altPrice = alt.unitPrice * effectivePriceFactor
        const diffPct = currentPrice > 0 ? Math.round(((altPrice - currentPrice) / currentPrice) * 100) : 0
        return (
          <div className="inline-flex items-center gap-2xs whitespace-nowrap">
            <span className="text-mono-xs text-fg tabular-nums">
              {formatUsd(altPrice, altPrice < 1 ? 3 : 2)}
            </span>
            <span className={`text-mono-xs tabular-nums ${diffPct <= 0 ? 'text-fg-success' : 'text-fg-warning'}`}>
              {diffPct > 0 ? `+${diffPct}%` : `${diffPct}%`}
            </span>
          </div>
        )
      }
    },
    {
      id: 'action',
      header: '',
      align: 'end',
      renderCell: (alt) => (
        <Button
          variant="outline"
          color="neutral"
          size="xs"
          onClick={() => {
            if (selectedPart) {
              handleSubstituteAlternate(selectedPart, alt)
            }
          }}
        >
          <RiSwapLine />
          替換
        </Button>
      )
    }
  ], [selectedPart, effectivePriceFactor])

  const kpiCards: Array<{
    id: KpiFilterId
    label: string
    value: number
    sub: string
    tone?: 'danger' | 'warning' | 'info'
  }> = [
    { id: 'all', label: '料件', value: metrics.totalItems, sub: `${metrics.totalPlacementQty} 顆元件` },
    { id: 'risk', label: '高風險', value: metrics.highRiskCount, sub: '風險分數 70 以上', tone: 'danger' },
    { id: 'eol', label: '停產 / EOL', value: metrics.eolCount, sub: '需在量產前替換', tone: 'danger' },
    { id: 'low-stock', label: '低庫存', value: metrics.lowStockCount, sub: '庫存少於 500', tone: 'warning' },
    { id: 'unmatched', label: '未配對', value: metrics.unmatchedCount, sub: '尚未對應 ERP 料號', tone: 'info' }
  ]

  const batchTierKey = batchQty >= 5000 ? '5000' : batchQty >= 1000 ? '1000' : batchQty >= 500 ? '500' : '100'
  const failedComplianceCount = complianceRules.filter((r) => r.status === 'fail').length

  const expectedPaneCount = isWideInspector ? 3 : 2
  const activeWorkbenchLayout = workbenchLayout.length === expectedPaneCount
    ? workbenchLayout
    : isWideInspector
      ? [20, 56, 24]
      : [20, 80]
  const showTree = activeWorkbenchLayout[0] > 0.01

  const handleToggleTree = () => {
    const next = [...activeWorkbenchLayout]
    if (next[0] > 0.01) {
      setLastTreeSize(next[0])
      next[1] = next[1] + next[0]
      next[0] = 0
    } else {
      const restore = Math.min(Math.max(lastTreeSize, 15), 32, Math.max(15, next[1] - 38))
      next[0] = restore
      next[1] = next[1] - restore
    }
    setWorkbenchLayout(next)
  }

  const treePanelNode = (
    <Panel
      id="bom-tree-panel"
      layer="layer-1"
      defaultSize={20}
      minSize={15}
      maxSize={32}
      collapsible
      aria-label="結構"
    >
      <PanelHeader>
        <span className="text-label-xs text-fg font-medium">結構</span>
        <span className="text-mono-xs text-fg-subtle tabular-nums">{parts.length}</span>
      </PanelHeader>

      <PanelBody padding="sm" className="flex flex-col justify-between gap-sm">
        <div className="flex flex-col gap-2xs min-h-0 flex-1">
          <Tree
            aria-label="NX-480 結構"
            selectionMode="single"
            disallowEmptySelection
            defaultExpandedKeys={['all', 'io', 'mcu']}
            value={[treeSelectedId]}
            onValueChange={(keys) => {
              const next = keys[0]
              if (next) {
                handleTreeSelection(next)
              }
            }}
            className="max-h-[26rem] bg-base"
          >
            <TreeItem id="all" textValue="NX-480 主板總成">
              <TreeItemContent>
                <span className="flex items-center justify-between gap-2xs w-full text-caption-md font-medium">
                  <span className="inline-flex items-center gap-xs truncate">
                    <RiFolderOpenLine className="w-icon-xs h-icon-xs shrink-0 text-fg-subtle" />
                    <span className="truncate">NX-480 總成</span>
                  </span>
                  <span className="text-mono-xs text-fg-subtle tabular-nums shrink-0">{parts.length}</span>
                </span>
              </TreeItemContent>

              {SUBSYSTEM_NODES.map((node) => {
                const group = subsystemGroups[node.id]
                return (
                  <TreeItem key={node.id} id={node.id} textValue={`${node.code} ${node.name}`}>
                    <TreeItemContent>
                      <span className="flex items-center justify-between gap-2xs w-full text-caption-md">
                        <span className="inline-flex items-center gap-xs truncate">
                          <RiCpuLine className="w-icon-xs h-icon-xs shrink-0 text-fg-subtle" />
                          <span className="truncate">{node.code} · {node.name}</span>
                        </span>
                        <span className="inline-flex items-center gap-2xs text-mono-xs tabular-nums shrink-0">
                          {group.alertCount > 0 && <StatusDot tone="danger" />}
                          <span className="text-fg-subtle">{group.items.length}</span>
                        </span>
                      </span>
                    </TreeItemContent>

                    {group.items.map((part) => {
                      const hasAlert = part.risk === 'high' || part.lifecycle === 'eol' || part.lifecycle === 'obsolete'
                      return (
                        <TreeItem
                          key={part.id}
                          id={part.id}
                          textValue={`${part.refDes} ${part.mpn}`}
                        >
                          <TreeItemContent>
                            <span className="flex items-center justify-between gap-2xs w-full text-caption-sm">
                              <span className="inline-flex items-center gap-2xs truncate">
                                <Badge
                                  color="danger"
                                  size="xs"
                                  dot
                                  invisible={!hasAlert}
                                >
                                  <RiFileList2Line className="w-icon-xs h-icon-xs shrink-0 text-fg-subtle" />
                                </Badge>
                                <span className="text-mono-xs text-fg font-medium shrink-0">{part.refDes}</span>
                                <span className="text-fg-subtle truncate">{part.mpn}</span>
                              </span>
                            </span>
                          </TreeItemContent>
                        </TreeItem>
                      )
                    })}
                  </TreeItem>
                )
              })}
            </TreeItem>
          </Tree>
        </div>

        <div className="shrink-0 flex flex-col gap-xs pt-sm border-t border-subtle">
          <div className="flex items-center justify-between">
            <span className="text-label-xs text-fg font-medium">生命週期</span>
            <span className="text-mono-xs text-fg-subtle">
              {subsystem === 'all' ? '全部' : SUBSYSTEM_MAP[subsystem].code}
            </span>
          </div>
          <LifecycleSummary
            parts={subsystem === 'all' ? parts : parts.filter((p) => p.subsystem === subsystem)}
          />
        </div>
      </PanelBody>
    </Panel>
  )

  const bomTablePanelNode = (
    <Panel id="bom-table-panel" layer="base" defaultSize={56} minSize={30}>
      <PanelHeader className="flex-wrap">
        <div className="flex flex-wrap items-center gap-xs flex-1 min-w-0">
          <div className="w-full sm:w-[13.5rem]">
            <SearchField
              aria-label="搜尋料件"
              size="xs"
              placeholder="搜尋料號、位號、製造商"
              value={searchQuery}
              onValueChange={(val) => {
                setSearchQuery(val)
                setPage(1)
              }}
            />
          </div>

          <Select
            aria-label="篩選子系統"
            size="xs"
            value={subsystem}
            onValueChange={(k) => {
              if (!k) return
              const next = k as SubsystemId
              setSubsystem(next)
              setTreeSelectedId(next)
              setPage(1)
            }}
            className="lg:hidden w-[7.5rem]"
          >
            <SelectItem id="all">全部模組</SelectItem>
            {SUBSYSTEM_NODES.map((node) => (
              <SelectItem key={node.id} id={node.id}>
                {node.code} · {node.name}
              </SelectItem>
            ))}
          </Select>

          <Select
            aria-label="篩選生命週期"
            size="xs"
            value={lifecycleFilter}
            onValueChange={(k) => {
              if (!k) return
              setLifecycleFilter(k as 'all' | LifecycleStatus)
              setPage(1)
            }}
            className="w-[7rem]"
          >
            <SelectItem id="all">全部週期</SelectItem>
            <SelectItem id="active">量產中</SelectItem>
            <SelectItem id="nrnd">NRND</SelectItem>
            <SelectItem id="eol">即將停產</SelectItem>
            <SelectItem id="obsolete">已停產</SelectItem>
          </Select>

          <Select
            aria-label="篩選供應風險"
            size="xs"
            value={riskFilter}
            onValueChange={(k) => {
              if (!k) return
              setRiskFilter(k as 'all' | RiskLevel)
              setPage(1)
            }}
            className="w-[6.5rem]"
          >
            <SelectItem id="all">全部風險</SelectItem>
            <SelectItem id="low">低風險</SelectItem>
            <SelectItem id="medium">中風險</SelectItem>
            <SelectItem id="high">高風險</SelectItem>
          </Select>

          <Switch
            size="sm"
            label="只顯示問題"
            checked={issuesOnly}
            onCheckedChange={(checked) => {
              setIssuesOnly(checked)
              setPage(1)
            }}
          />

          {hasActiveFilters && (
            <Button
              variant="ghost"
              color="neutral"
              size="xs"
              onClick={resetFilters}
            >
              <RiFilterOffLine />
              重設
            </Button>
          )}
        </div>

        <div className="flex items-center gap-xs shrink-0">
          <div className="hidden md:flex items-center gap-2xs">
            <span className="text-caption-sm text-fg-subtle">數量</span>
            <ToggleButtonGroup
              aria-label="生產數量"
              selectionMode="single"
              disallowEmptySelection
              value={[batchTierKey]}
              onValueChange={(keys) => {
                const next = keys[0]
                if (next) setBatchQty(Number(next))
              }}
            >
              <ToggleButton id="100" size="xs">100</ToggleButton>
              <ToggleButton id="500" size="xs">500</ToggleButton>
              <ToggleButton id="1000" size="xs">1K</ToggleButton>
              <ToggleButton id="5000" size="xs">5K</ToggleButton>
            </ToggleButtonGroup>
          </div>

          <ToggleButtonGroup
            aria-label="表格密度"
            selectionMode="single"
            disallowEmptySelection
            value={[tableDensity]}
            onValueChange={(keys) => {
              const next = keys[0] as 'sm' | 'md' | undefined
              if (next) setTableDensity(next)
            }}
          >
            <ToggleButton id="sm" size="xs">緊湊</ToggleButton>
            <ToggleButton id="md" size="xs">標準</ToggleButton>
          </ToggleButtonGroup>

          <Button
            variant="outline"
            color="neutral"
            size="xs"
            onClick={() => setMobileInspectorOpen(true)}
            className="xl:hidden"
          >
            <RiLayoutRightLine />
            詳細資訊
          </Button>
        </div>
      </PanelHeader>

      <PanelBody>
        <Table
          aria-label="BOM 清單"
          size={tableDensity}
          striped
          stickyHeader
          selectionMode="single"
          selectionBehavior="replace"
          value={selectedPart ? [selectedPart.id] : []}
          onValueChange={(keys) => {
            const next = keys[0]
            if (next) {
              setSelectedPartId(next)
              setTreeSelectedId(next)
            }
          }}
          sortDescriptor={sortDescriptor}
          onSortChange={(next) => {
            setSortDescriptor(next)
            setPage(1)
          }}
          columns={mainColumns}
          items={pageRows}
          renderEmptyState={() => (
            <div className="flex flex-col items-center justify-center py-xl gap-xs text-center">
              <span className="text-label-sm text-fg">沒有符合條件的料件</span>
              <Button variant="subtle" color="neutral" size="xs" onClick={resetFilters}>
                清除篩選
              </Button>
            </div>
          )}
        />
      </PanelBody>

      <PanelFooter className="flex-wrap">
        <div className="flex items-center gap-sm text-caption-sm text-fg-subtle tabular-nums">
          <span>
            {sortedParts.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, sortedParts.length)}，共 {sortedParts.length} 筆
          </span>
          <Separator orientation="vertical" className="h-3" />
          <span>
            小計 <span className="text-mono-xs text-fg">{formatUsd(filteredSubtotalCost, 2)}</span> / 片
          </span>
        </div>

        <Pagination
          total={totalPages}
          page={safePage}
          onChange={setPage}
          size="xs"
          variant="compact"
        />
      </PanelFooter>
    </Panel>
  )

  const bottomDockPanelNode = (
    <Panel id="bom-dock-panel" layer="layer-1" defaultSize={44} minSize={24}>
      <PanelBody padding="sm">
        <Tabs
          variant="underline"
          value={bottomTab}
          onValueChange={(k) => setBottomTab(k as 'analytics' | 'alternates' | 'compliance')}
        >
          <TabList aria-label="分析">
            <Tab id="analytics">成本</Tab>
            <Tab id="alternates">
              <span className="inline-flex items-center gap-2xs">
                替代料件
                <span className="text-mono-xs text-fg-subtle tabular-nums">{selectedPart?.alternates.length ?? 0}</span>
              </span>
            </Tab>
            <Tab id="compliance">
              <span className="inline-flex items-center gap-2xs">
                合規檢查
                {failedComplianceCount > 0 && (
                  <span className="text-mono-xs text-fg-danger tabular-nums">{failedComplianceCount}</span>
                )}
              </span>
            </Tab>
          </TabList>

          <TabPanel id="analytics">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-sm pt-sm">
              <Panel layer="base" radius="xs">
                <PanelHeader>
                  <span className="text-label-xs text-fg font-medium">各模組單板成本</span>
                  <span className="text-mono-xs text-fg-subtle tabular-nums shrink-0">
                    {formatUsd(metrics.boardUnitCost, 2)}
                  </span>
                </PanelHeader>
                <PanelBody padding="sm">
                  <SubsystemCostChart parts={parts} priceFactor={effectivePriceFactor} />
                </PanelBody>
              </Panel>

              <Panel layer="base" radius="xs">
                <PanelHeader>
                  <div className="flex flex-col gap-3xs min-w-0">
                    <span className="text-label-xs text-fg font-medium truncate">單價走勢</span>
                  </div>
                  <span className="text-mono-xs text-fg-subtle truncate">
                    {selectedPart ? `${selectedPart.refDes} · ${selectedPart.mpn}` : '—'}
                  </span>
                </PanelHeader>
                <PanelBody padding="sm">
                  {selectedPart && (
                    <PartTrendChart
                      data={selectedPart.trend}
                      metric="unitPrice"
                      priceFactor={effectivePriceFactor}
                      height={188}
                    />
                  )}
                </PanelBody>
              </Panel>
            </div>
          </TabPanel>

          <TabPanel id="alternates">
            <div className="flex flex-col gap-xs pt-sm">
              <div className="flex flex-wrap items-center justify-between gap-xs">
                <div className="flex items-center gap-xs text-caption-md">
                  <span className="text-fg-subtle">目前料件</span>
                  {selectedPart ? (
                    <span className="inline-flex items-center gap-2xs">
                      <span className="text-mono-xs text-fg font-medium">
                        {selectedPart.refDes} · {selectedPart.mpn}
                      </span>
                      <StatusText tone={LIFECYCLE_TONE[selectedPart.lifecycle]}>{LIFECYCLE_LABEL[selectedPart.lifecycle]}</StatusText>
                    </span>
                  ) : (
                    <span>—</span>
                  )}
                </div>
                <span className="text-caption-sm text-fg-subtle">
                  替換後，清單、成本與合規檢查會一起更新。
                </span>
              </div>

              <div className="overflow-x-auto">
                <Table
                  aria-label="替代料件清單"
                  size="sm"
                  striped
                  bordered
                  columns={alternateColumns}
                  items={selectedPart?.alternates ?? []}
                  renderEmptyState={() => (
                    <div className="py-md text-center text-caption-md text-fg-subtle">
                      沒有替代料件。
                    </div>
                  )}
                />
              </div>
            </div>
          </TabPanel>

          <TabPanel id="compliance">
            <div className="flex flex-col gap-sm pt-sm">
              <Alert
                color={failedComplianceCount > 0 ? 'danger' : 'success'}
                variant="subtle"
                icon={failedComplianceCount > 0 ? undefined : <RiShieldCheckLine />}
                title={
                  failedComplianceCount > 0
                    ? `${failedComplianceCount} 項檢查未通過`
                    : '所有檢查都已通過'
                }
              >
                {failedComplianceCount > 0
                  ? '點擊下方的位號，到「替代料件」分頁替換。'
                  : '目前版本可以進入量產。'}
              </Alert>

              <Panel layer="base" radius="xs">
                <div className="flex flex-col divide-y divide-subtle">
                  {complianceRules.map((rule) => (
                    <div key={rule.id} className="flex flex-wrap items-start justify-between gap-sm p-xs">
                      <div className="flex items-start gap-xs min-w-0 flex-1">
                        <div className="pt-3xs">
                          <Checkbox
                            aria-label={`確認 ${rule.title}`}
                            checked={rule.verified}
                            onCheckedChange={(checked) => {
                              setComplianceSignOff((prev) => ({ ...prev, [rule.id]: checked }))
                            }}
                          />
                        </div>
                        <div className="flex flex-col gap-3xs min-w-0">
                          <div className="flex flex-wrap items-center gap-2xs">
                            <span className="text-mono-xs text-fg-subtle">{rule.code}</span>
                            <span className="text-label-xs text-fg font-medium">{rule.title}</span>
                            <span className="text-caption-sm text-fg-subtle">({rule.standard})</span>
                          </div>
                          <p className="text-caption-sm text-fg-subtle m-none">{rule.detail}</p>
                          {rule.affectedRefDes.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2xs pt-3xs">
                              <span className="text-caption-sm text-fg-subtle">位號</span>
                              {rule.affectedRefDes.map((ref) => {
                                const matchedPart = parts.find((p) => p.refDes === ref)
                                return (
                                  <Button
                                    key={ref}
                                    variant="outline"
                                    color="neutral"
                                    size="xs"
                                    onClick={() => {
                                      if (matchedPart) {
                                        setSelectedPartId(matchedPart.id)
                                        setTreeSelectedId(matchedPart.id)
                                        setBottomTab('alternates')
                                      }
                                    }}
                                  >
                                    {ref}
                                  </Button>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      </div>

                      <StatusText tone={rule.status === 'pass' ? 'success' : rule.status === 'warning' ? 'warning' : 'danger'}>
                        {rule.status === 'pass' ? '通過' : rule.status === 'warning' ? '缺少文件' : '未通過'}
                      </StatusText>
                    </div>
                  ))}
                </div>
              </Panel>
            </div>
          </TabPanel>
        </Tabs>
      </PanelBody>
    </Panel>
  )

  return (
    <section
      id="bom-dashboard-demo"
      aria-label="BOM 管理範例"
      className="w-full flex flex-col gap-md"
    >
      <div className="rounded-sm bg-layer-2 p-xs flex flex-col gap-xs shadow-elevation-sm">
        <Panel layer="layer-1">
          <PanelHeader className="flex-wrap">
            <div className="flex flex-wrap items-center gap-xs min-w-0">
              <TooltipTrigger>
                <Button
                  variant="ghost"
                  color="neutral"
                  size="xs"
                  icon
                  aria-label={showTree ? '收合結構' : '展開結構'}
                  onClick={handleToggleTree}
                  className="hidden lg:inline-flex"
                >
                  <RiLayoutLeftLine />
                </Button>
                <Tooltip>{showTree ? '收合結構' : '展開結構'}</Tooltip>
              </TooltipTrigger>

              <Breadcrumbs size="sm" aria-label="路徑">
                <Breadcrumb>
                  <BreadcrumbLink onClick={() => resetFilters()}>硬體專案</BreadcrumbLink>
                </Breadcrumb>
                <Breadcrumb>
                  <BreadcrumbLink onClick={() => resetFilters()}>NX-480 感測模組</BreadcrumbLink>
                </Breadcrumb>
                <Breadcrumb>
                  <BreadcrumbLink>BOM</BreadcrumbLink>
                </Breadcrumb>
              </Breadcrumbs>

              <Separator orientation="vertical" className="hidden sm:block h-4" />

              <Select
                aria-label="版本"
                size="xs"
                value={revisionId}
                onValueChange={(k) => {
                  if (!k) return
                  const next = k as BomRevisionId
                  setRevisionId(next)
                  const targetRev = BOM_REVISIONS.find((r) => r.id === next)
                  if (targetRev) {
                    toast.info(`已切換至 ${targetRev.label}`, targetRev.description)
                  }
                }}
                className="w-[11.5rem]"
              >
                {BOM_REVISIONS.map((rev) => (
                  <SelectItem key={rev.id} id={rev.id}>
                    {rev.label}
                  </SelectItem>
                ))}
              </Select>
            </div>

            <div className="flex items-center gap-2xs shrink-0">
              <span className="hidden md:inline-flex items-center gap-2xs text-mono-xs text-fg-subtle mr-2xs">
                <span className="w-2 h-2 rounded-full bg-success-solid" />
                上次同步 {lastSyncedAt}
              </span>

              <TooltipTrigger>
                <Button
                  variant="outline"
                  color="neutral"
                  size="xs"
                  onClick={handleScanSupplyChain}
                >
                  <RiRefreshLine />
                  <span className="hidden sm:inline">同步庫存</span>
                </Button>
                <Tooltip>從通路更新庫存與生命週期</Tooltip>
              </TooltipTrigger>

              <Menu
                trigger={(
                  <Button variant="outline" color="neutral" size="xs">
                    <RiDownloadLine />
                    <span className="hidden sm:inline">匯出</span>
                  </Button>
                )}
              >
                <MenuPopover placement="bottom end">
                  <MenuList
                    aria-label="匯出"
                    onAction={(key) => {
                      const labels: Record<string, string> = { csv: 'CSV', erp: 'ERP 成本表', json: 'JSON' }
                      toast.success('已匯出', `${labels[String(key)] ?? '檔案'}，${filteredParts.length} 筆`)
                    }}
                  >
                    <MenuItem id="csv">CSV</MenuItem>
                    <MenuItem id="erp">ERP 成本表</MenuItem>
                    <MenuItem id="json">JSON</MenuItem>
                  </MenuList>
                </MenuPopover>
              </Menu>

              <Button
                variant="solid"
                color="primary"
                size="xs"
                onClick={() => setAddModalOpen(true)}
              >
                <RiAddLine />
                新增料件
              </Button>
            </div>
          </PanelHeader>

          <div
            role="group"
            aria-label="摘要"
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6"
          >
            {kpiCards.map((card) => {
              const isActive = kpiFilter === card.id
              return (
                <button
                  key={card.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    setKpiFilter((prev) => (prev === card.id && card.id !== 'all' ? 'all' : card.id))
                    setPage(1)
                  }}
                  className={`flex flex-col items-start gap-3xs px-sm py-xs text-left border-r border-b lg:border-b-0 border-subtle cursor-pointer transition-colors duration-fast hover:bg-layer-1-hover focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-focus focus-visible:-outline-offset-2 ${isActive ? 'bg-layer-1-selected ring-sm ring-inset ring-strong' : 'bg-transparent'}`}
                >
                  <span className="text-caption-sm text-fg-subtle truncate">{card.label}</span>
                  <span className={`text-heading-md font-mono tabular-nums leading-none ${card.tone && card.value > 0 ? toneTextClass(card.tone) : 'text-fg'}`}>
                    {card.value}
                  </span>
                  <span className="text-caption-sm text-fg-muted truncate w-full">{card.sub}</span>
                </button>
              )
            })}

            <div className="flex flex-col items-start justify-between gap-3xs px-sm py-xs bg-base">
              <span className="text-caption-sm text-fg-subtle">單板成本</span>
              <span className="text-heading-md text-fg font-mono tabular-nums leading-none">
                {formatUsd(metrics.boardUnitCost, 2)}
              </span>
              <span className="text-caption-sm text-fg-muted tabular-nums truncate w-full">
                {batchQty.toLocaleString()} 片：{formatUsd(metrics.boardUnitCost * batchQty, 0)}
              </span>
            </div>
          </div>
        </Panel>

        {isDesktopWorkbench ? (
          <div className="h-[54rem] min-h-0">
            <PanelGroup
              orientation="horizontal"
              gap="xs"
              layout={activeWorkbenchLayout}
              onLayoutChange={(next) => {
                setWorkbenchLayout(next)
                if (next[0] >= 15) {
                  setLastTreeSize(next[0])
                }
              }}
            >
              {treePanelNode}
              <PanelResizeHandle aria-label="調整結構寬度" />

              <PanelGroup
                id="bom-center-group"
                orientation="vertical"
                gap="xs"
                defaultSize={isWideInspector ? 56 : 80}
                minSize={38}
              >
                {bomTablePanelNode}
                <PanelResizeHandle aria-label="調整清單高度" />
                {bottomDockPanelNode}
              </PanelGroup>

              {isWideInspector && <PanelResizeHandle aria-label="調整詳細資訊寬度" />}
              {isWideInspector && (
                <Panel
                  id="bom-inspector-panel"
                  layer="layer-1"
                  defaultSize={24}
                  minSize={18}
                  maxSize={36}
                  collapsible
                  aria-label="詳細資訊"
                >
                  <PanelHeader>
                    <span className="text-label-xs text-fg font-medium">詳細資訊</span>
                  </PanelHeader>
                  <PanelBody padding="sm">
                    <BomInspectorPanel
                      part={selectedPart}
                      priceFactor={revision.priceMultiplier}
                      batchQty={batchQty}
                      onBatchQtyChange={setBatchQty}
                      onToggleLock={handleToggleLock}
                      onUpdateNote={handleUpdateNote}
                      onJumpToAlternates={() => setBottomTab('alternates')}
                    />
                  </PanelBody>
                </Panel>
              )}
            </PanelGroup>
          </div>
        ) : (
          <div className="flex flex-col gap-xs">
            {bomTablePanelNode}
            {bottomDockPanelNode}
          </div>
        )}
      </div>

      <Sheet
        position="right"
        size="md"
        title="詳細資訊"
        description={selectedPart ? `${selectedPart.refDes} · ${selectedPart.mpn}` : undefined}
        open={mobileInspectorOpen}
        onOpenChange={setMobileInspectorOpen}
        contentClassName="p-md"
      >
        <BomInspectorPanel
          part={selectedPart}
          priceFactor={revision.priceMultiplier}
          batchQty={batchQty}
          onBatchQtyChange={setBatchQty}
          onToggleLock={handleToggleLock}
          onUpdateNote={handleUpdateNote}
          onJumpToAlternates={() => {
            setMobileInspectorOpen(false)
            setBottomTab('alternates')
          }}
        />
      </Sheet>

      <AddPartModal
        isOpen={addModalOpen}
        onOpenChange={setAddModalOpen}
        onAddPart={handleAddPart}
      />
    </section>
  )
}

export default BomDashboard
