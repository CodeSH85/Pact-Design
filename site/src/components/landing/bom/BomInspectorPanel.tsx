import { useState, type ReactNode } from 'react'
import {
  Alert,
  Button,
  Select,
  SelectItem,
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
import { PartTrendChart, type TrendMetric } from './BomCharts'
import { StatusText, toneTextClass } from './BomStatus'
import {
  LIFECYCLE_LABEL,
  LIFECYCLE_TONE,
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
        <span className="text-label-sm text-fg">未選取料件</span>
        <span className="text-caption-md text-fg-subtle">從清單中選取料件以查看詳細資訊。</span>
      </div>
    )
  }

  const subsystem = SUBSYSTEM_MAP[part.subsystem]
  const volumeDiscount = getVolumeDiscount(batchQty)
  const effectiveUnitPrice = part.unitPrice * priceFactor * volumeDiscount
  const batchExtendedCost = effectiveUnitPrice * part.qty * batchQty
  const trendSlice = part.trend.slice(-Number(timeframe))

  const handleCopyMpn = () => {
    void navigator.clipboard?.writeText(part.mpn)
    setCopied(true)
    toast.info('已複製', part.mpn)
    window.setTimeout(() => setCopied(false), 1500)
  }

  const riskTone = RISK_TONE[part.risk]
  const showWarning = part.risk === 'high' || part.lifecycle === 'eol' || part.lifecycle === 'obsolete'

  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-2xs pb-sm">
        <div className="flex items-center justify-between gap-xs">
          <span className="text-mono-xs text-fg-subtle truncate">
            {part.refDes} · {subsystem.code} {subsystem.name}
          </span>
          <div className="flex items-center gap-3xs shrink-0">
            <TooltipTrigger>
              <ToggleButton
                size="xs"
                variant="ghost"
                icon
                pressed={Boolean(part.locked)}
                onPressedChange={() => onToggleLock(part.id)}
                aria-label={part.locked ? '解除鎖定' : '鎖定料號'}
              >
                {part.locked ? <RiLockLine /> : <RiLockUnlockLine />}
              </ToggleButton>
              <Tooltip>{part.locked ? '解除鎖定' : '鎖定料號'}</Tooltip>
            </TooltipTrigger>
            <TooltipTrigger>
              <Button
                variant="ghost"
                color="neutral"
                size="xs"
                icon
                aria-label="開啟規格書"
                onClick={() => toast.info('規格書', `${part.mpn}`)}
              >
                <RiExternalLinkLine />
              </Button>
              <Tooltip>規格書</Tooltip>
            </TooltipTrigger>
          </div>
        </div>
        <div className="flex items-center gap-2xs min-w-0">
          <h3 className="text-heading-xs font-mono text-fg m-none truncate">{part.mpn}</h3>
          <TooltipTrigger>
            <Button
              variant="ghost"
              color="neutral"
              size="xs"
              icon
              aria-label="複製料號"
              onClick={handleCopyMpn}
            >
              {copied ? <RiCheckLine /> : <RiFileCopyLine />}
            </Button>
            <Tooltip>複製料號</Tooltip>
          </TooltipTrigger>
        </div>
        <span className="text-caption-md text-fg-muted">{part.manufacturer}</span>
        <p className="text-caption-md text-fg-subtle m-none">{part.description}</p>
      </div>

      {showWarning && (
        <Alert
          color={part.lifecycle === 'obsolete' || part.stock === 0 ? 'danger' : 'warning'}
          variant="subtle"
          title={part.lifecycle === 'obsolete' ? '已停產' : part.lifecycle === 'eol' ? '即將停產' : '供應風險偏高'}
          action={part.alternates.length > 0 ? (
            <Button variant="outline" color="neutral" size="xs" onClick={onJumpToAlternates}>
              <RiSwapLine />
              查看替代料（{part.alternates.length}）
            </Button>
          ) : undefined}
          className="mb-sm"
        >
          交期 {part.leadTimeWeeks} 週，庫存 {part.stock.toLocaleString()} pcs。
        </Alert>
      )}

      <Section title="狀態">
        <dl className="grid grid-cols-2 gap-x-sm gap-y-xs m-none">
          <Field label="生命週期">
            <StatusText tone={LIFECYCLE_TONE[part.lifecycle]}>{LIFECYCLE_LABEL[part.lifecycle]}</StatusText>
          </Field>
          <Field label="供應風險">
            <span className={`text-mono-xs tabular-nums ${toneTextClass(riskTone)}`}>
              {part.riskScore}
              <span className="text-fg-subtle"> / 100</span>
            </span>
          </Field>
          <Field label="RoHS">
            <StatusText tone={part.rohs ? 'success' : 'danger'}>{part.rohs ? '符合' : '缺少聲明'}</StatusText>
          </Field>
          <Field label="REACH">
            <StatusText tone={part.reach ? 'success' : 'warning'}>{part.reach ? '符合' : '缺少聲明'}</StatusText>
          </Field>
          <Field label="單價">
            <span className="text-mono-xs text-fg tabular-nums">{formatUsd(effectiveUnitPrice, effectiveUnitPrice < 1 ? 3 : 2)}</span>
          </Field>
          <Field label="交期">
            <span className="text-mono-xs text-fg tabular-nums">{part.leadTimeWeeks} 週</span>
          </Field>
          <Field label="庫存">
            <span className={`text-mono-xs tabular-nums ${part.stock === 0 ? 'text-fg-danger' : part.stock < 500 ? 'text-fg-warning' : 'text-fg'}`}>
              {part.stock.toLocaleString()}
            </span>
          </Field>
          <Field label="用量 / MOQ">
            <span className="text-mono-xs text-fg tabular-nums">{part.qty} / {part.moq.toLocaleString()}</span>
          </Field>
        </dl>
      </Section>

      <Section
        title="走勢"
        action={(
          <div className="flex items-center gap-2xs">
            <Select
              aria-label="指標"
              size="xs"
              value={trendMetric}
              onValueChange={(k) => {
                if (k) setTrendMetric(k as TrendMetric)
              }}
              className="w-[5.5rem]"
            >
              <SelectItem id="unitPrice">單價</SelectItem>
              <SelectItem id="availability">供貨評分</SelectItem>
              <SelectItem id="leadTimeWeeks">交期</SelectItem>
            </Select>
            <Select
              aria-label="期間"
              size="xs"
              value={timeframe}
              onValueChange={(k) => {
                if (k) setTimeframe(k as '3' | '6' | '12')
              }}
              className="w-[4.75rem]"
            >
              <SelectItem id="3">3 個月</SelectItem>
              <SelectItem id="6">6 個月</SelectItem>
              <SelectItem id="12">12 個月</SelectItem>
            </Select>
          </div>
        )}
      >
        <PartTrendChart
          data={trendSlice}
          metric={trendMetric}
          priceFactor={priceFactor * volumeDiscount}
          height={132}
        />
      </Section>

      <Section title="規格">
        <dl className="grid grid-cols-2 gap-x-sm gap-y-xs m-none">
          <Field label="分類"><span className="text-caption-md text-fg">{part.category}</span></Field>
          <Field label="封裝"><span className="text-mono-xs text-fg">{part.packageType}</span></Field>
          <Field label="規格"><span className="text-caption-md text-fg">{part.valueSpec}</span></Field>
          <Field label="原理圖"><span className="text-mono-xs text-fg-muted">{subsystem.sheet}</span></Field>
        </dl>
      </Section>

      <Section title="通路報價" action={<span className="text-caption-sm text-fg-subtle tabular-nums">{part.quotes.length} 家</span>}>
        <ul className="flex flex-col list-none m-none p-none divide-y divide-subtle">
          {part.quotes.map((q) => {
            const quotePrice = q.unitPrice * priceFactor * volumeDiscount
            return (
              <li key={q.vendor} className="flex items-center justify-between gap-xs py-2xs first:pt-none last:pb-none">
                <div className="flex flex-col">
                  <span className="text-label-xs text-fg font-medium">{q.vendor}</span>
                  <span className="text-caption-sm text-fg-subtle tabular-nums">
                    庫存 {q.stock.toLocaleString()} · {q.leadTimeWeeks} 週
                  </span>
                </div>
                <div className="flex items-center gap-2xs">
                  <span className="text-mono-xs text-fg tabular-nums">
                    {formatUsd(quotePrice, quotePrice < 1 ? 3 : 2)}
                  </span>
                  <Button
                    variant="ghost"
                    color="neutral"
                    size="xs"
                    icon
                    aria-label={`加入 ${q.vendor} 詢價單`}
                    onClick={() => toast.success('已加入詢價單', `${q.vendor} · ${part.mpn} × ${(batchQty * part.qty).toLocaleString()}`)}
                  >
                    <RiShoppingCartLine />
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      </Section>

      <Section title="批量試算">
        <div className="flex flex-col gap-sm">
          <Slider
            label="生產數量"
            size="sm"
            min={100}
            max={5000}
            step={100}
            value={batchQty}
            onValueChange={onBatchQtyChange}
          />
          <dl className="grid grid-cols-2 gap-x-sm m-none">
            <Field label="數量折扣">
              <span className="text-mono-xs text-fg tabular-nums">{Math.round((1 - volumeDiscount) * 100)}%</span>
            </Field>
            <Field label="採購總額">
              <span className="text-mono-xs text-fg tabular-nums">{formatUsd(batchExtendedCost, 0)}</span>
            </Field>
          </dl>
          <TextField
            label="備註"
            size="sm"
            value={part.note}
            onValueChange={(val) => onUpdateNote(part.id, val)}
            placeholder="替代評估或採購注意事項"
          />
        </div>
      </Section>
    </div>
  )
}

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-xs py-sm border-t border-subtle">
      <div className="flex items-center justify-between gap-xs min-h-6">
        <h4 className="m-none text-label-xs font-medium text-fg">{title}</h4>
        {action}
      </div>
      {children}
    </section>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3xs min-w-0">
      <dt className="text-caption-sm text-fg-subtle">{label}</dt>
      <dd className="m-none min-w-0">{children}</dd>
    </div>
  )
}
