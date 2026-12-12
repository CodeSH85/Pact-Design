import { useState } from 'react'
import {
  Alert,
  Button,
  Chip,
  Select,
  SelectItem,
  Separator,
  Slider,
  TextField,
  ToggleButton,
  Tooltip,
  TooltipTrigger,
  toast
} from '@pact-design/react'
import {
  RiCheckLine,
  RiExternalLinkLine,
  RiFileCopyLine,
  RiLockLine,
  RiLockUnlockLine,
  RiShoppingCartLine,
  RiSwapLine
} from '@remixicon/react'
import { PartTrendChart, RiskMeterBar, type TrendMetric } from './BomCharts'
import {
  LIFECYCLE_LABEL,
  LIFECYCLE_TONE,
  RISK_LABEL,
  RISK_TONE,
  SUBSYSTEM_MAP,
  formatUsd,
  getVolumeDiscount,
  type BomPart
} from './bom-data'

interface BomInspectorPanelProps {
  part: BomPart | null
  priceFactor: number
  batchQty: number
  onBatchQtyChange: (qty: number) => void
  onToggleLock: (partId: string) => void
  onUpdateNote: (partId: string, note: string) => void
  onJumpToAlternates: () => void
}

export function BomInspectorPanel({
  part,
  priceFactor,
  batchQty,
  onBatchQtyChange,
  onToggleLock,
  onUpdateNote,
  onJumpToAlternates
}: BomInspectorPanelProps) {
  const [timeframe, setTimeframe] = useState<'3' | '6' | '12'>('12')
  const [trendMetric, setTrendMetric] = useState<TrendMetric>('unitPrice')
  const [copied, setCopied] = useState(false)

  if (!part) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-lg text-center gap-xs">
        <span className="text-label-sm text-fg">尚未選取料件</span>
        <span className="text-caption-md text-fg-subtle">
          請從左側 BOM 結構樹或清單點選任一料件以檢視供應風險、通路報價與替代建議。
        </span>
      </div>
    )
  }

  const subsystem = SUBSYSTEM_MAP[part.subsystem]
  const volumeDiscount = getVolumeDiscount(batchQty)
  const effectiveUnitPrice = part.unitPrice * priceFactor * volumeDiscount
  const extendedUnitCost = effectiveUnitPrice * part.qty
  const batchExtendedCost = extendedUnitCost * batchQty
  const trendSlice = part.trend.slice(-Number(timeframe))

  const handleCopyMpn = () => {
    void navigator.clipboard?.writeText(part.mpn)
    setCopied(true)
    toast.info('已複製料號', `${part.mpn} 已複製至剪貼簿。`)
    window.setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="flex flex-col gap-sm">
      {/* Selected Part Header */}
      <div className="flex flex-col gap-xs pb-sm border-b border-subtle">
        <div className="flex items-start justify-between gap-xs">
          <div className="flex flex-col gap-3xs min-w-0">
            <div className="flex items-center gap-2xs">
              <span className="text-mono-xs text-fg bg-muted px-2xs py-3xs rounded-2xs border border-default font-medium">
                {part.refDes}
              </span>
              <span className="text-caption-sm text-fg-subtle truncate">
                {subsystem.code} · {subsystem.name}
              </span>
            </div>
            <div className="flex items-center gap-2xs min-w-0">
              <h3 className="text-heading-xs font-mono text-fg m-none truncate">{part.mpn}</h3>
              <TooltipTrigger>
                <Button
                  variant="ghost"
                  color="neutral"
                  size="xs"
                  icon
                  aria-label="複製製造商料號"
                  onClick={handleCopyMpn}
                >
                  {copied ? <RiCheckLine /> : <RiFileCopyLine />}
                </Button>
                <Tooltip>複製 MPN</Tooltip>
              </TooltipTrigger>
            </div>
            <span className="text-caption-md text-fg-muted truncate">{part.manufacturer}</span>
          </div>

          <div className="flex items-center gap-2xs shrink-0">
            <TooltipTrigger>
              <ToggleButton
                size="xs"
                isSelected={Boolean(part.locked)}
                onChange={() => onToggleLock(part.id)}
                aria-label={part.locked ? '解除料號鎖定' : '鎖定工程料號'}
              >
                {part.locked ? <RiLockLine /> : <RiLockUnlockLine />}
              </ToggleButton>
              <Tooltip>{part.locked ? '已鎖定工程料號' : '鎖定此料號'}</Tooltip>
            </TooltipTrigger>
            <TooltipTrigger>
              <Button
                variant="ghost"
                color="neutral"
                size="xs"
                icon
                aria-label="檢視原廠規格書"
                onClick={() => toast.info('開啟規格書預覽', `已載入 ${part.mpn} 原廠 Datasheet 摘要。`)}
              >
                <RiExternalLinkLine />
              </Button>
              <Tooltip>原廠規格書</Tooltip>
            </TooltipTrigger>
          </div>
        </div>

        {/* State Chips */}
        <div className="flex flex-wrap items-center gap-2xs">
          <Chip size="xs" color={LIFECYCLE_TONE[part.lifecycle]}>
            {LIFECYCLE_LABEL[part.lifecycle]}
          </Chip>
          <Chip size="xs" color={RISK_TONE[part.risk]}>
            {RISK_LABEL[part.risk]}
          </Chip>
          <Chip size="xs" color={part.rohs ? 'neutral' : 'danger'}>
            RoHS {part.rohs ? '符合' : '缺失'}
          </Chip>
          <Chip size="xs" color={part.reach ? 'neutral' : 'warning'}>
            REACH {part.reach ? '符合' : '待補件'}
          </Chip>
        </div>

        <p className="text-caption-md text-fg-subtle m-none leading-snug">
          {part.description}
        </p>
      </div>

      {/* Risk Warning Alert (State-related) */}
      {(part.risk === 'high' || part.lifecycle === 'eol' || part.lifecycle === 'obsolete') && (
        <Alert
          color={part.lifecycle === 'obsolete' || part.stock === 0 ? 'danger' : 'warning'}
          variant="subtle"
          title={part.lifecycle === 'obsolete' ? '料件已停產且零庫存' : '供應鏈高風險警示'}
          action={part.alternates.length > 0 ? (
            <Button
              variant="outline"
              color="neutral"
              size="xs"
              onClick={onJumpToAlternates}
            >
              <RiSwapLine />
              檢視 {part.alternates.length} 項替代料
            </Button>
          ) : undefined}
        >
          交期達 {part.leadTimeWeeks} 週，現貨庫存 {part.stock.toLocaleString()} pcs，建議評估替代料件。
        </Alert>
      )}

      {/* Risk Score + Key Telemetry */}
      <div className="flex flex-col gap-xs p-xs rounded-xs bg-default border border-subtle">
        <RiskMeterBar score={part.riskScore} />
        <div className="grid grid-cols-3 gap-xs pt-2xs border-t border-subtle">
          <div className="flex flex-col gap-3xs">
            <span className="text-caption-sm text-fg-subtle">預估單價</span>
            <span className="text-mono-sm text-fg tabular-nums font-medium">
              {formatUsd(effectiveUnitPrice, effectiveUnitPrice < 1 ? 3 : 2)}
            </span>
          </div>
          <div className="flex flex-col gap-3xs">
            <span className="text-caption-sm text-fg-subtle">原廠交期</span>
            <span className="text-mono-sm text-fg tabular-nums font-medium">
              {part.leadTimeWeeks} 週
            </span>
          </div>
          <div className="flex flex-col gap-3xs">
            <span className="text-caption-sm text-fg-subtle">通路現貨</span>
            <span className={`text-mono-sm tabular-nums font-medium ${part.stock === 0 ? 'text-fg-danger' : part.stock < 500 ? 'text-fg-warning' : 'text-fg'}`}>
              {part.stock.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Market Trend Mini Chart */}
      <div className="flex flex-col gap-xs p-xs rounded-xs bg-default border border-subtle">
        <div className="flex items-center justify-between gap-xs">
          <span className="text-label-xs text-fg font-medium">市場走勢追蹤</span>
          <div className="flex items-center gap-2xs">
            <Select
              aria-label="選擇走勢指標"
              size="xs"
              selectedKey={trendMetric}
              onSelectionChange={(k) => setTrendMetric(String(k) as TrendMetric)}
              className="w-[6.5rem]"
            >
              <SelectItem id="unitPrice">單價走勢</SelectItem>
              <SelectItem id="availability">供貨評分</SelectItem>
              <SelectItem id="leadTimeWeeks">交期變化</SelectItem>
            </Select>
            <Select
              aria-label="選擇時間範圍"
              size="xs"
              selectedKey={timeframe}
              onSelectionChange={(k) => setTimeframe(String(k) as '3' | '6' | '12')}
              className="w-[4.75rem]"
            >
              <SelectItem id="3">3 個月</SelectItem>
              <SelectItem id="6">6 個月</SelectItem>
              <SelectItem id="12">12 個月</SelectItem>
            </Select>
          </div>
        </div>
        <PartTrendChart
          data={trendSlice}
          metric={trendMetric}
          priceFactor={priceFactor * volumeDiscount}
          height={132}
        />
      </div>

      {/* Specs Metadata Section */}
      <div className="flex flex-col gap-xs p-xs rounded-xs bg-default border border-subtle">
        <span className="text-label-xs text-fg font-medium">基本規格與封裝</span>
        <dl className="grid grid-cols-2 gap-x-sm gap-y-2xs m-none text-caption-sm">
          <div className="flex flex-col gap-3xs">
            <dt className="text-fg-subtle">元件分類</dt>
            <dd className="m-none text-fg font-medium truncate">{part.category}</dd>
          </div>
          <div className="flex flex-col gap-3xs">
            <dt className="text-fg-subtle">封裝形式</dt>
            <dd className="m-none text-mono-xs text-fg">{part.packageType}</dd>
          </div>
          <div className="flex flex-col gap-3xs">
            <dt className="text-fg-subtle">關鍵電氣規格</dt>
            <dd className="m-none text-fg">{part.valueSpec}</dd>
          </div>
          <div className="flex flex-col gap-3xs">
            <dt className="text-fg-subtle">單板用量 / MOQ</dt>
            <dd className="m-none text-mono-xs text-fg tabular-nums">
              {part.qty} pcs / {part.moq.toLocaleString()}
            </dd>
          </div>
          <div className="flex flex-col gap-3xs col-span-2 pt-2xs border-t border-subtle">
            <dt className="text-fg-subtle">原理圖頁次</dt>
            <dd className="m-none text-mono-xs text-fg-muted">{subsystem.sheet}</dd>
          </div>
        </dl>
      </div>

      {/* Distributor Quotes Section */}
      <div className="flex flex-col gap-xs p-xs rounded-xs bg-default border border-subtle">
        <div className="flex items-center justify-between">
          <span className="text-label-xs text-fg font-medium">授權通路報價</span>
          <span className="text-mono-xs text-fg-subtle tabular-nums">{part.quotes.length} 家通路</span>
        </div>
        <div className="flex flex-col divide-y divide-subtle">
          {part.quotes.map((q) => {
            const quotePrice = q.unitPrice * priceFactor * volumeDiscount
            return (
              <div key={q.vendor} className="flex items-center justify-between gap-xs py-2xs first:pt-none last:pb-none">
                <div className="flex flex-col">
                  <span className="text-label-xs text-fg font-medium">{q.vendor}</span>
                  <span className="text-caption-sm text-fg-subtle tabular-nums">
                    庫存 {q.stock.toLocaleString()} · {q.leadTimeWeeks}w
                  </span>
                </div>
                <div className="flex items-center gap-xs">
                  <span className="text-mono-xs text-fg tabular-nums">
                    {formatUsd(quotePrice, quotePrice < 1 ? 3 : 2)}
                  </span>
                  <Button
                    variant="subtle"
                    color="neutral"
                    size="xs"
                    icon
                    aria-label={`向 ${q.vendor} 建立詢價`}
                    onClick={() => toast.success('已加入採購詢價單', `${q.vendor} · ${part.mpn} (${batchQty * part.qty} pcs)`)}
                  >
                    <RiShoppingCartLine />
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Volume Simulation & Engineering Note */}
      <div className="flex flex-col gap-sm p-xs rounded-xs bg-default border border-subtle">
        <span className="text-label-xs text-fg font-medium">批量成本試算與備註</span>
        <Slider
          label={`目標投產規模（${batchQty.toLocaleString()} 板）`}
          size="sm"
          minValue={100}
          maxValue={5000}
          step={100}
          value={batchQty}
          onChange={(val) => onBatchQtyChange(typeof val === 'number' ? val : val[0])}
        />
        <div className="grid grid-cols-2 gap-xs p-xs rounded-2xs bg-subtle border border-subtle text-caption-sm">
          <div className="flex flex-col gap-3xs">
            <span className="text-fg-subtle">階梯折扣</span>
            <span className="text-mono-xs text-fg tabular-nums font-medium">
              {Math.round((1 - volumeDiscount) * 100)}% OFF
            </span>
          </div>
          <div className="flex flex-col gap-3xs">
            <span className="text-fg-subtle">批次採購總額</span>
            <span className="text-mono-xs text-fg tabular-nums font-medium">
              {formatUsd(batchExtendedCost, 0)}
            </span>
          </div>
        </div>
        <Separator />
        <TextField
          label="工程備註"
          size="sm"
          value={part.note}
          onValueChange={(val) => onUpdateNote(part.id, val)}
          placeholder="輸入替代評估或採購注意事項..."
        />
      </div>
    </div>
  )
}
