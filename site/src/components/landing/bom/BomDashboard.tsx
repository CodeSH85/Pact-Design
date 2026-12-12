import { useMemo, useState } from 'react'
import {
  Alert,
  Badge,
  Breadcrumb,
  BreadcrumbLink,
  Breadcrumbs,
  Button,
  Checkbox,
  Chip,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  Pagination,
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
  type TableColumnDef,
  type TableProps
} from '@pact-design/react'
import {
  RiAddLine,
  RiCheckDoubleLine,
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
import { LifecycleDonutChart, PartTrendChart, SubsystemCostChart } from './BomCharts'
import { BomInspectorPanel } from './BomInspectorPanel'
import {
  BOM_REVISIONS,
  INITIAL_BOM_PARTS,
  INITIAL_COMPLIANCE_RULES,
  LIFECYCLE_LABEL,
  LIFECYCLE_TONE,
  RISK_LABEL,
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

const PAGE_SIZE = 7
const SUBSYSTEM_IDS = new Set<string>(['all', ...SUBSYSTEM_NODES.map((n) => n.id)])

export function BomDashboard() {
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
  const [showTree, setShowTree] = useState(true)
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
            ? `全部 ${parts.length} 項料件皆已提供原廠 RoHS-3 無鉛聲明書。`
            : `尚有 ${missingRoHS.length} 項料件缺少 RoHS-3 合規聲明。`,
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
            ? '所有料件皆已完成 EU REACH (241 SVHC) 聲明稽核。'
            : `尚有 ${missingReach.length} 項料件缺少最新版 REACH SVHC 聲明（${missingReach.join('、')}）。`,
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
            ? 'BOM 清單已無停產 (Obsolete) 或 EOL 料件，符合量產凍結門檻。'
            : `偵測到 ${obsoleteOrEol.length} 項停產或即將停產料件（${obsoleteOrEol.join('、')}），請至替代料件比對分頁完成替換。`,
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
    toast.success(
      '供應鏈即時掃描完成',
      `已同步 ${parts.length} 項料件之 DigiKey、Mouser、Arrow 庫存與生命週期狀態。`
    )
  }

  const handleSubstituteAlternate = (targetPart: BomPart, alt: AlternatePart) => {
    if (targetPart.locked) {
      toast.warning('料號已鎖定', `${targetPart.refDes} (${targetPart.mpn}) 目前為工程鎖定狀態，請先於右側檢視器解除鎖定。`)
      return
    }

    setParts((prev) =>
      prev.map((item) => {
        if (item.id !== targetPart.id) return item
        const oldAsAlt: AlternatePart = {
          id: `alt-prev-${Date.now()}`,
          mpn: item.mpn,
          manufacturer: item.manufacturer,
          description: `原選用料件：${item.description}`,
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
          note: `已於即時 BOM 替換自 ${item.mpn}（${alt.compatibility}）。`,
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

    toast.success(
      '已完成替代料件切換',
      `${targetPart.refDes} 已由 ${targetPart.mpn} 更新為 ${alt.mpn}，成本與風險指標已重新計算。`
    )
  }

  const handleToggleLock = (partId: string) => {
    setParts((prev) =>
      prev.map((item) => {
        if (item.id !== partId) return item
        const nextLocked = !item.locked
        toast.info(
          nextLocked ? '已鎖定工程料號' : '已解除料號鎖定',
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
      header: '製造商料號 (MPN)',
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
              <Chip size="xs" color="info">待配對</Chip>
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
        <Chip size="xs" color={LIFECYCLE_TONE[row.lifecycle]}>
          {LIFECYCLE_LABEL[row.lifecycle]}
        </Chip>
      )
    },
    {
      id: 'riskScore',
      header: '供應風險',
      allowsSorting: true,
      renderCell: (row) => (
        <div className="inline-flex items-center gap-2xs whitespace-nowrap">
          <Chip size="xs" color={RISK_TONE[row.risk]}>
            {RISK_LABEL[row.risk]}
          </Chip>
          <span className="text-mono-xs text-fg-subtle tabular-nums">{row.riskScore}</span>
        </div>
      )
    },
    {
      id: 'stock',
      header: '通路現貨',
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
      header: '預估單價',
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
      header: '替代料號 / 製造商',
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
      header: '相容等級',
      renderCell: (alt) => (
        <Chip size="xs" color="neutral">
          {alt.compatibility}
        </Chip>
      )
    },
    {
      id: 'lifecycle',
      header: '生命週期',
      renderCell: (alt) => (
        <Chip size="xs" color={LIFECYCLE_TONE[alt.lifecycle]}>
          {LIFECYCLE_LABEL[alt.lifecycle]}
        </Chip>
      )
    },
    {
      id: 'stock',
      header: '現貨 / 交期',
      align: 'end',
      renderCell: (alt) => (
        <span className="text-mono-xs text-fg tabular-nums whitespace-nowrap">
          {alt.stock.toLocaleString()} · {alt.leadTimeWeeks}w
        </span>
      )
    },
    {
      id: 'unitPrice',
      header: '單價與價差',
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
      header: '操作',
      align: 'end',
      renderCell: (alt) => (
        <Button
          variant="subtle"
          color="primary"
          size="xs"
          onClick={() => {
            if (selectedPart) {
              handleSubstituteAlternate(selectedPart, alt)
            }
          }}
        >
          <RiSwapLine />
          套用替換
        </Button>
      )
    }
  ], [selectedPart, effectivePriceFactor])

  const kpiCards: Array<{
    id: KpiFilterId
    label: string
    value: string
    sub: string
    stateChip?: { color: 'danger' | 'warning' | 'info' | 'success'; label: string }
  }> = [
    {
      id: 'all',
      label: '總料件項目',
      value: `${metrics.totalItems}`,
      sub: `共 ${metrics.totalPlacementQty} 顆元件`
    },
    {
      id: 'risk',
      label: '高風險料件',
      value: `${metrics.highRiskCount}`,
      sub: metrics.highRiskCount > 0 ? '需評估第二來源' : '供應鏈穩定',
      stateChip: metrics.highRiskCount > 0
        ? { color: 'danger', label: '異常' }
        : { color: 'success', label: '正常' }
    },
    {
      id: 'eol',
      label: 'EOL / 已停產',
      value: `${metrics.eolCount}`,
      sub: metrics.eolCount > 0 ? '建議立即替換' : '無停產風險',
      stateChip: metrics.eolCount > 0
        ? { color: 'danger', label: '阻斷' }
        : { color: 'success', label: '正常' }
    },
    {
      id: 'low-stock',
      label: '低庫存警示',
      value: `${metrics.lowStockCount}`,
      sub: '授權通路 < 500 pcs',
      stateChip: metrics.lowStockCount > 0
        ? { color: 'warning', label: '警戒' }
        : { color: 'success', label: '充足' }
    },
    {
      id: 'unmatched',
      label: '待配對料號',
      value: `${metrics.unmatchedCount}`,
      sub: metrics.unmatchedCount > 0 ? '尚未綁定 ERP 料號' : '全部配對完成',
      stateChip: metrics.unmatchedCount > 0
        ? { color: 'info', label: '待確認' }
        : { color: 'success', label: '完成' }
    }
  ]

  const batchTierKey = batchQty >= 5000 ? '5000' : batchQty >= 1000 ? '1000' : batchQty >= 500 ? '500' : '100'
  const failedComplianceCount = complianceRules.filter((r) => r.status === 'fail').length

  return (
    <section
      id="bom-dashboard-demo"
      aria-label="即時 BOM 供應鏈儀表板互動示範"
      className="w-full flex flex-col gap-md"
    >
      {/* Section Framing Heading */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-sm">
        <div className="flex flex-col gap-2xs max-w-[44rem]">
          <div className="flex items-center gap-xs">
            <Chip size="xs" color="neutral">互動場景示範</Chip>
            <span className="text-mono-xs text-fg-subtle">
              LIVE BOM · SUPPLY CHAIN WORKBENCH
            </span>
          </div>
          <h2 className="text-heading-lg text-fg m-none">
            高資訊密度工程工作區：即時 BOM 風險分析儀表板
          </h2>
          <p className="text-body-sm text-fg-subtle m-none">
            以 Pact Design 元件、中性階層表面與緊湊排版尺度組裝的電子硬體物料清單系統。試著展開左側 BOM 結構樹、點擊 KPI 卡片篩選異常料件、切換版本或套用替代料件，觀察成本、法規稽核與圖表如何即時聯動。
          </p>
        </div>

        <div className="flex items-center gap-xs shrink-0">
          <Chip size="xs" color="neutral">
            批次量產：{batchQty.toLocaleString()} 板
          </Chip>
          <Chip size="xs" color="neutral">
            {revision.tag} · {revision.label.split('（')[0]}
          </Chip>
        </div>
      </div>

      {/* Main Dashboard Workbench Shell */}
      <div className="rounded-sm border border-default bg-default shadow-elevation-sm overflow-hidden flex flex-col">
        {/* 1. Workspace Command Header */}
        <div className="flex flex-wrap items-center justify-between gap-xs px-sm sm:px-md py-xs bg-subtle border-b border-default">
          <div className="flex flex-wrap items-center gap-xs min-w-0">
            <TooltipTrigger>
              <Button
                variant="ghost"
                color="neutral"
                size="xs"
                icon
                aria-label={showTree ? '收合 BOM 結構樹面板' : '展開 BOM 結構樹面板'}
                onClick={() => setShowTree((prev) => !prev)}
                className="hidden lg:inline-flex"
              >
                <RiLayoutLeftLine />
              </Button>
              <Tooltip>{showTree ? '收合 BOM 結構樹面板' : '展開 BOM 結構樹面板'}</Tooltip>
            </TooltipTrigger>

            <Breadcrumbs size="sm" aria-label="BOM 工作區路徑">
              <Breadcrumb>
                <BreadcrumbLink onClick={() => resetFilters()}>硬體專案</BreadcrumbLink>
              </Breadcrumb>
              <Breadcrumb>
                <BreadcrumbLink onClick={() => resetFilters()}>NX-480 感測模組</BreadcrumbLink>
              </Breadcrumb>
              <Breadcrumb>
                <BreadcrumbLink>即時 BOM</BreadcrumbLink>
              </Breadcrumb>
            </Breadcrumbs>

            <Separator orientation="vertical" className="hidden sm:block h-4" />

            <Select
              aria-label="選擇 BOM 版本"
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
              同步於 {lastSyncedAt}
            </span>

            <TooltipTrigger>
              <Button
                variant="outline"
                color="neutral"
                size="xs"
                onClick={handleScanSupplyChain}
              >
                <RiRefreshLine />
                <span className="hidden sm:inline">掃描供應鏈</span>
              </Button>
              <Tooltip>重新同步授權通路庫存與生命週期</Tooltip>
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
                  aria-label="匯出 BOM 報表"
                  onAction={(key) => {
                    const labels: Record<string, string> = {
                      csv: 'CSV 採購清單',
                      erp: 'ERP 成本核對表',
                      json: 'JSON 結構化料表'
                    }
                    toast.success('報表匯出完成', `已產生 ${revision.id.toUpperCase()} ${labels[String(key)] ?? '檔案'}（共 ${filteredParts.length} 筆）。`)
                  }}
                >
                  <MenuItem id="csv">匯出 CSV 採購明細</MenuItem>
                  <MenuItem id="erp">匯出 ERP 批量成本表</MenuItem>
                  <MenuItem id="json">匯出 JSON 資料交換檔</MenuItem>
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
        </div>

        {/* 2. Interactive KPI Telemetry Strip (Neutral chrome; state shown strictly via Chip) */}
        <div
          role="group"
          aria-label="BOM 健康度摘要指標"
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border-b border-default bg-subtle"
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
                className={`flex flex-col items-start gap-3xs px-sm py-xs text-left border-r border-b lg:border-b-0 border-subtle cursor-pointer transition-colors duration-fast hover:bg-subtle-hover focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-focus focus-visible:-outline-offset-2 ${isActive ? 'bg-subtle-selected ring-sm ring-inset ring-strong' : 'bg-transparent'}`}
              >
                <div className="flex items-center justify-between gap-2xs w-full">
                  <span className="text-caption-sm text-fg-subtle truncate">{card.label}</span>
                  {card.stateChip && (
                    <Chip size="xs" color={card.stateChip.color}>
                      {card.stateChip.label}
                    </Chip>
                  )}
                </div>
                <span className="text-heading-md text-fg font-mono tabular-nums leading-none">
                  {card.value}
                </span>
                <span className="text-caption-sm text-fg-muted truncate w-full">{card.sub}</span>
              </button>
            )
          })}

          {/* 6th Tile: Live Unit & Batch Cost Readout (Neutral) */}
          <div className="flex flex-col items-start justify-between gap-3xs px-sm py-xs bg-default">
            <span className="text-caption-sm text-fg-subtle">預估單板 BOM 成本</span>
            <span className="text-heading-md text-fg font-mono tabular-nums leading-none">
              {formatUsd(metrics.boardUnitCost, 2)}
            </span>
            <span className="text-caption-sm text-fg-muted tabular-nums truncate w-full">
              {batchQty.toLocaleString()} 板合計 {formatUsd(metrics.boardUnitCost * batchQty, 0)}
            </span>
          </div>
        </div>

        {/* 3. Main Split Workbench Body */}
        <div className="flex flex-1 min-w-0">
          {/* Left Rail: Multi-level BOM Tree + Lifecycle Health Donut */}
          {showTree && (
            <aside
              aria-label="BOM 結構樹"
              className="hidden lg:flex w-[16rem] shrink-0 flex-col justify-between gap-sm border-r border-default bg-subtle p-xs"
            >
              <div className="flex flex-col gap-2xs min-h-0 flex-1">
                <div className="flex items-center justify-between px-xs pt-2xs">
                  <span className="text-label-xs text-fg font-medium">BOM 結構樹</span>
                  <span className="text-mono-xs text-fg-subtle tabular-nums">{parts.length} 料件</span>
                </div>

                <Tree
                  aria-label="NX-480 BOM 階層結構"
                  selectionMode="single"
                  disallowEmptySelection
                  defaultExpandedKeys={['all', 'io', 'mcu']}
                  selectedKeys={new Set([treeSelectedId])}
                  onSelectionChange={(keys) => {
                    if (keys === 'all') return
                    const next = [...keys][0]
                    if (typeof next === 'string') {
                      handleTreeSelection(next)
                    }
                  }}
                  className="max-h-[28rem] bg-default"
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
                                <Badge
                                  color="danger"
                                  size="xs"
                                  dot
                                  invisible={group.alertCount === 0}
                                >
                                  <RiCpuLine className="w-icon-xs h-icon-xs shrink-0 text-fg-subtle" />
                                </Badge>
                                <span className="truncate">{node.code} · {node.name}</span>
                              </span>
                              <span className="text-mono-xs text-fg-subtle tabular-nums shrink-0">
                                {group.items.length}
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

              <div className="flex flex-col gap-xs pt-xs border-t border-subtle px-2xs shrink-0">
                <div className="flex items-center justify-between">
                  <span className="text-label-xs text-fg font-medium">生命週期分佈</span>
                  <span className="text-mono-xs text-fg-subtle tabular-nums">
                    {subsystem === 'all' ? '全板' : SUBSYSTEM_MAP[subsystem].code}
                  </span>
                </div>
                <LifecycleDonutChart
                  parts={subsystem === 'all' ? parts : parts.filter((p) => p.subsystem === subsystem)}
                />
              </div>
            </aside>
          )}

          {/* Center Stage: Filter Toolbar + BOM Table + Bottom Analytics/Alternates/Compliance Tabs */}
          <div className="flex-1 min-w-0 flex flex-col bg-default">
            {/* Dense Filter & Density Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-xs px-sm py-xs border-b border-subtle bg-subtle">
              <div className="flex flex-wrap items-center gap-xs flex-1 min-w-0">
                <div className="w-full sm:w-[13.5rem]">
                  <SearchField
                    aria-label="搜尋 BOM 料件"
                    size="xs"
                    placeholder="搜尋 MPN、位號、製造商..."
                    value={searchQuery}
                    onValueChange={(val) => {
                      setSearchQuery(val)
                      setPage(1)
                    }}
                  />
                </div>

                {/* Mobile/Tablet Subsystem selector when Tree rail is hidden */}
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
                  label="僅看異常"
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
                  <span className="text-caption-sm text-fg-subtle">投產量</span>
                  <ToggleButtonGroup
                    aria-label="選擇投產批量"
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
                  檢視料件
                </Button>
              </div>
            </div>

            {/* Primary Interactive BOM Table */}
            <div className="w-full overflow-x-auto">
              <Table
                aria-label="即時 BOM 物料清單"
                size={tableDensity}
                striped
                stickyHeader
                selectionMode="single"
                selectionBehavior="replace"
                selectedKeys={selectedPart ? new Set([selectedPart.id]) : new Set()}
                onSelectionChange={(keys) => {
                  if (keys === 'all') return
                  const next = [...keys][0]
                  if (typeof next === 'string') {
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
                    <span className="text-label-sm text-fg">找不到符合條件的料件</span>
                    <span className="text-caption-md text-fg-subtle">
                      請調整搜尋關鍵字或清除篩選條件。
                    </span>
                    <Button variant="subtle" color="neutral" size="xs" onClick={resetFilters}>
                      重設所有篩選
                    </Button>
                  </div>
                )}
              />
            </div>

            {/* Table Footer Bar */}
            <div className="flex flex-wrap items-center justify-between gap-xs px-sm py-xs border-t border-subtle bg-subtle">
              <div className="flex items-center gap-sm text-caption-sm text-fg-subtle tabular-nums">
                <span>
                  顯示 {sortedParts.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, sortedParts.length)} / 共 {sortedParts.length} 筆
                </span>
                <Separator orientation="vertical" className="h-3" />
                <span>
                  篩選小計：<strong className="text-mono-xs text-fg">{formatUsd(filteredSubtotalCost, 2)}</strong> / 板
                </span>
              </div>

              <Pagination
                total={totalPages}
                page={safePage}
                onChange={setPage}
                size="xs"
                variant="compact"
              />
            </div>

            {/* Bottom Tabbed Dock: Analytics / Alternate Parts / Compliance */}
            <div className="border-t border-default bg-subtle p-sm">
              <Tabs
                variant="underline"
                value={bottomTab}
                onValueChange={(k) => setBottomTab(k as 'analytics' | 'alternates' | 'compliance')}
              >
                <TabList aria-label="BOM 深度分析分頁">
                  <Tab id="analytics">成本與趨勢分析</Tab>
                  <Tab id="alternates">
                    <span className="inline-flex items-center gap-2xs">
                      替代料件比對
                      <Chip size="xs" color="neutral">
                        {selectedPart?.alternates.length ?? 0}
                      </Chip>
                    </span>
                  </Tab>
                  <Tab id="compliance">
                    <span className="inline-flex items-center gap-2xs">
                      法規與量產稽核
                      {failedComplianceCount > 0 ? (
                        <Chip size="xs" color="danger">{failedComplianceCount} 項未過</Chip>
                      ) : (
                        <Chip size="xs" color="success">全數通過</Chip>
                      )}
                    </span>
                  </Tab>
                </TabList>

                <TabPanel id="analytics">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-sm pt-sm">
                    <div className="flex flex-col gap-xs p-sm rounded-xs bg-default border border-subtle">
                      <div className="flex items-center justify-between gap-xs">
                        <div className="flex flex-col gap-3xs">
                          <span className="text-label-xs text-fg font-medium">子系統單板成本與風險分佈</span>
                          <span className="text-caption-sm text-fg-subtle">
                            主色為單板成本 (USD)，輔色為該模組平均風險指數
                          </span>
                        </div>
                        <span className="text-mono-xs text-fg-subtle tabular-nums">
                          {formatUsd(metrics.boardUnitCost, 2)}
                        </span>
                      </div>
                      <SubsystemCostChart parts={parts} priceFactor={effectivePriceFactor} />
                    </div>

                    <div className="flex flex-col gap-xs p-sm rounded-xs bg-default border border-subtle">
                      <div className="flex items-center justify-between gap-xs">
                        <div className="flex flex-col gap-3xs min-w-0">
                          <span className="text-label-xs text-fg font-medium truncate">
                            單價波動軌跡：{selectedPart ? `${selectedPart.refDes} · ${selectedPart.mpn}` : '—'}
                          </span>
                          <span className="text-caption-sm text-fg-subtle">
                            近 12 個月授權通路加權平均單價（含批量折扣）
                          </span>
                        </div>
                        {selectedPart && (
                          <Chip size="xs" color={RISK_TONE[selectedPart.risk]}>
                            {RISK_LABEL[selectedPart.risk]}
                          </Chip>
                        )}
                      </div>
                      {selectedPart && (
                        <PartTrendChart
                          data={selectedPart.trend}
                          metric="unitPrice"
                          priceFactor={effectivePriceFactor}
                          height={188}
                        />
                      )}
                    </div>
                  </div>
                </TabPanel>

                <TabPanel id="alternates">
                  <div className="flex flex-col gap-xs pt-sm">
                    <div className="flex flex-wrap items-center justify-between gap-xs">
                      <div className="flex items-center gap-xs text-caption-md">
                        <span className="text-fg-subtle">目前比對基準：</span>
                        {selectedPart ? (
                          <span className="inline-flex items-center gap-2xs">
                            <span className="text-mono-xs text-fg font-medium">
                              {selectedPart.refDes} · {selectedPart.mpn}
                            </span>
                            <Chip size="xs" color={LIFECYCLE_TONE[selectedPart.lifecycle]}>
                              {LIFECYCLE_LABEL[selectedPart.lifecycle]}
                            </Chip>
                          </span>
                        ) : (
                          <span>—</span>
                        )}
                      </div>
                      <span className="text-caption-sm text-fg-subtle">
                        點擊「套用替換」可即時更新主 BOM 表、單板成本與法規稽核結果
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
                            此料件尚無已建檔的建議替代料件。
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
                          ? `量產凍結稽核未通過（${failedComplianceCount} 項阻斷條件）`
                          : '所有量產門檻與法規檢核項目均已通過'
                      }
                    >
                      {failedComplianceCount > 0
                        ? '請選取標記為 EOL 或已停產之料件，並於「替代料件比對」分頁套用推薦替代料以解除阻斷。'
                        : '現行 BOM 版本的環境法規與料件生命週期皆符合量產標準，可進行發包作業。'}
                    </Alert>

                    <div className="flex flex-col divide-y divide-subtle rounded-xs border border-subtle bg-default">
                      {complianceRules.map((rule) => (
                        <div key={rule.id} className="flex flex-wrap items-start justify-between gap-sm p-xs">
                          <div className="flex items-start gap-xs min-w-0 flex-1">
                            <div className="pt-3xs">
                              <Checkbox
                                aria-label={`簽核確認 ${rule.title}`}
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
                                  <span className="text-caption-sm text-fg-subtle">影響位號：</span>
                                  {rule.affectedRefDes.map((ref) => {
                                    const matchedPart = parts.find((p) => p.refDes === ref)
                                    return (
                                      <Button
                                        key={ref}
                                        variant="outline"
                                        color="danger"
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

                          <Chip
                            size="xs"
                            color={rule.status === 'pass' ? 'success' : rule.status === 'warning' ? 'warning' : 'danger'}
                            icon={rule.status === 'pass' ? <RiCheckDoubleLine /> : undefined}
                          >
                            {rule.status === 'pass' ? '通過' : rule.status === 'warning' ? '待補件' : '阻斷'}
                          </Chip>
                        </div>
                      ))}
                    </div>
                  </div>
                </TabPanel>
              </Tabs>
            </div>
          </div>

          {/* Right Rail: Dense Part Inspector (Desktop xl+) */}
          <aside
            aria-label="料件詳細檢視面板"
            className="hidden xl:flex w-[22rem] shrink-0 flex-col border-l border-default bg-subtle p-sm overflow-y-auto max-h-[54rem]"
          >
            <BomInspectorPanel
              part={selectedPart}
              priceFactor={revision.priceMultiplier}
              batchQty={batchQty}
              onBatchQtyChange={setBatchQty}
              onToggleLock={handleToggleLock}
              onUpdateNote={handleUpdateNote}
              onJumpToAlternates={() => setBottomTab('alternates')}
            />
          </aside>
        </div>
      </div>

      {/* Responsive Inspector Sheet for < xl screens */}
      <Sheet
        position="right"
        size="md"
        title="料件風險與報價檢視"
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

      {/* Add Custom Part Modal */}
      <AddPartModal
        isOpen={addModalOpen}
        onOpenChange={setAddModalOpen}
        onAddPart={handleAddPart}
      />
    </section>
  )
}

export default BomDashboard
