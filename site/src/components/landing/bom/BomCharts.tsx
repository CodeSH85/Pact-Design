import { useId } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis
} from 'recharts'
import {
  LIFECYCLE_LABEL,
  SUBSYSTEM_NODES,
  type BomPart,
  type LifecycleStatus,
  type TrendPoint
} from './bom-data'

const LIFECYCLE_COLORS: Record<LifecycleStatus, string> = {
  active: 'var(--pd-system-color-bg-success-solid)',
  nrnd: 'var(--pd-system-color-bg-warning-solid)',
  eol: 'var(--pd-system-color-bg-danger-solid)',
  obsolete: 'var(--pd-system-color-bg-neutral-solid)'
}

interface TooltipPayloadEntry {
  name?: string
  value?: number | string
  color?: string
  dataKey?: string
}

interface ChartTooltipProps {
  active?: boolean
  label?: string
  payload?: TooltipPayloadEntry[]
  formatValue?: (value: number | string, dataKey?: string) => string
}

function PactChartTooltip({ active, label, payload, formatValue }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null

  return (
    <div className="bg-base border border-default rounded-xs shadow-elevation-md px-xs py-2xs flex flex-col gap-3xs">
      {label !== undefined && (
        <span className="text-label-xs text-fg font-medium">{label}</span>
      )}
      {payload.map((entry, idx) => {
        const displayVal = formatValue && entry.value !== undefined
          ? formatValue(entry.value, entry.dataKey)
          : String(entry.value ?? '')
        return (
          <div key={`${entry.name ?? idx}`} className="flex items-center justify-between gap-md text-caption-sm">
            <span className="inline-flex items-center gap-2xs text-fg-muted">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="text-mono-xs text-fg tabular-nums">{displayVal}</span>
          </div>
        )
      })}
    </div>
  )
}

export function LifecycleDonutChart({ parts }: { parts: BomPart[] }) {
  const counts: Record<LifecycleStatus, number> = {
    active: 0,
    nrnd: 0,
    eol: 0,
    obsolete: 0
  }

  for (const part of parts) {
    counts[part.lifecycle] += 1
  }

  const total = parts.length
  const activePct = total > 0 ? Math.round((counts.active / total) * 100) : 0

  const data = (Object.keys(counts) as LifecycleStatus[])
    .filter((key) => counts[key] > 0)
    .map((key) => ({
      key,
      name: LIFECYCLE_LABEL[key],
      value: counts[key],
      fill: LIFECYCLE_COLORS[key]
    }))

  const safeData = data.length > 0
    ? data
    : [{ key: 'empty', name: '無資料', value: 1, fill: 'var(--pd-system-color-bg-layer-2)' }]

  return (
    <div className="flex flex-col gap-xs">
      <div className="relative h-[132px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={safeData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={40}
              outerRadius={56}
              paddingAngle={data.length > 1 ? 2 : 0}
              stroke="none"
              isAnimationActive={false}
            >
              {safeData.map((entry) => (
                <Cell key={entry.key} fill={entry.fill} />
              ))}
            </Pie>
            <RechartsTooltip
              content={
                <PactChartTooltip
                  formatValue={(val) => `${val} 項`}
                />
              }
            />
          </PieChart>
        </ResponsiveContainer>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-heading-sm text-fg tabular-nums">{activePct}%</span>
          <span className="text-caption-sm text-fg-subtle">量產健康度</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-xs gap-y-3xs">
        {(['active', 'nrnd', 'eol', 'obsolete'] as LifecycleStatus[]).map((status) => (
          <div key={status} className="flex items-center justify-between gap-2xs text-caption-sm">
            <span className="inline-flex items-center gap-2xs text-fg-muted truncate">
              <span
                className="w-2 h-2 rounded-2xs shrink-0"
                style={{ backgroundColor: LIFECYCLE_COLORS[status] }}
              />
              {LIFECYCLE_LABEL[status]}
            </span>
            <span className="text-mono-xs text-fg tabular-nums">{counts[status]}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function SubsystemCostChart({
  parts,
  priceFactor
}: {
  parts: BomPart[]
  priceFactor: number
}) {
  const chartData = SUBSYSTEM_NODES.map((node) => {
    const group = parts.filter((p) => p.subsystem === node.id)
    const cost = group.reduce((sum, p) => sum + p.unitPrice * p.qty * priceFactor, 0)
    const avgRisk = group.length > 0
      ? Math.round(group.reduce((sum, p) => sum + p.riskScore, 0) / group.length)
      : 0
    return {
      code: node.code,
      label: `${node.code} ${node.name}`,
      cost: Number(cost.toFixed(2)),
      avgRisk
    }
  })

  return (
    <div className="h-[188px] w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 8, left: -14, bottom: 0 }} barGap={4}>
          <CartesianGrid
            strokeDasharray="2 3"
            vertical={false}
            stroke="var(--pd-system-color-border-subtle)"
          />
          <XAxis
            dataKey="code"
            tick={{ fontSize: 11, fill: 'var(--pd-system-color-fg-subtle)' }}
            axisLine={{ stroke: 'var(--pd-system-color-border-subtle)' }}
            tickLine={false}
          />
          <YAxis
            yAxisId="cost"
            tick={{ fontSize: 11, fill: 'var(--pd-system-color-fg-subtle)' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `$${v}`}
          />
          <YAxis
            yAxisId="risk"
            orientation="right"
            domain={[0, 100]}
            hide
          />
          <RechartsTooltip
            cursor={{ fill: 'var(--pd-system-color-bg-base-hover)' }}
            content={(
              <PactChartTooltip
                formatValue={(val, key) => (key === 'cost' ? `$${Number(val).toFixed(2)}` : `${val} / 100`)}
              />
            )}
          />
          <Bar
            yAxisId="cost"
            dataKey="cost"
            name="子系統成本"
            fill="var(--pd-system-color-bg-primary-solid)"
            radius={[2, 2, 0, 0]}
            maxBarSize={24}
            isAnimationActive={false}
          />
          <Bar
            yAxisId="risk"
            dataKey="avgRisk"
            name="平均風險指標"
            fill="var(--pd-system-color-bg-secondary-solid)"
            radius={[2, 2, 0, 0]}
            maxBarSize={24}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export type TrendMetric = 'unitPrice' | 'availability' | 'leadTimeWeeks'

export function PartTrendChart({
  data,
  metric,
  priceFactor = 1,
  height = 148
}: {
  data: TrendPoint[]
  metric: TrendMetric
  priceFactor?: number
  height?: number
}) {
  const gradientId = useId().replace(/:/g, '')

  const normalized = data.map((pt) => ({
    ...pt,
    unitPrice: Number((pt.unitPrice * priceFactor).toFixed(4))
  }))

  const strokeColor = metric === 'unitPrice'
    ? 'var(--pd-system-color-bg-primary-solid)'
    : metric === 'availability'
      ? 'var(--pd-system-color-bg-success-solid)'
      : 'var(--pd-system-color-bg-warning-solid)'

  const metricLabel = metric === 'unitPrice'
    ? '預估單價'
    : metric === 'availability'
      ? '市場供貨評分'
      : '原廠交期'

  return (
    <div style={{ height }} className="w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={normalized} margin={{ top: 6, right: 6, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id={`grad-${gradientId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={strokeColor} stopOpacity={0.28} />
              <stop offset="95%" stopColor={strokeColor} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="2 3"
            vertical={false}
            stroke="var(--pd-system-color-border-subtle)"
          />
          <XAxis
            dataKey="month"
            tick={{ fontSize: 10, fill: 'var(--pd-system-color-fg-subtle)' }}
            axisLine={{ stroke: 'var(--pd-system-color-border-subtle)' }}
            tickLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            tick={{ fontSize: 10, fill: 'var(--pd-system-color-fg-subtle)' }}
            axisLine={false}
            tickLine={false}
            domain={metric === 'availability' ? [0, 5] : ['auto', 'auto']}
            tickFormatter={(v) => {
              if (metric === 'unitPrice') return `$${Number(v) < 1 ? Number(v).toFixed(2) : Number(v).toFixed(1)}`
              if (metric === 'leadTimeWeeks') return `${v}w`
              return String(v)
            }}
          />
          <RechartsTooltip
            content={(
              <PactChartTooltip
                formatValue={(val) => {
                  const num = Number(val)
                  if (metric === 'unitPrice') return `$${num < 1 ? num.toFixed(3) : num.toFixed(2)}`
                  if (metric === 'availability') return `${num.toFixed(1)} / 5.0`
                  return `${num} 週`
                }}
              />
            )}
          />
          <Area
            type="monotone"
            dataKey={metric}
            name={metricLabel}
            stroke={strokeColor}
            strokeWidth={2}
            fill={`url(#grad-${gradientId})`}
            dot={{ r: 2, fill: strokeColor, strokeWidth: 0 }}
            activeDot={{ r: 4, fill: strokeColor, stroke: 'var(--pd-system-color-bg-base)', strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export function RiskMeterBar({ score }: { score: number }) {
  const clamped = Math.max(0, Math.min(100, score))
  const barColor = clamped >= 70
    ? 'var(--pd-system-color-bg-danger-solid)'
    : clamped >= 40
      ? 'var(--pd-system-color-bg-warning-solid)'
      : 'var(--pd-system-color-bg-success-solid)'

  return (
    <div className="flex flex-col gap-3xs">
      <div className="flex items-center justify-between text-caption-sm">
        <span className="text-fg-subtle">綜合供應風險指數</span>
        <span className="text-mono-xs text-fg tabular-nums font-medium">{clamped} / 100</span>
      </div>
      <div
        role="progressbar"
        aria-label="綜合供應風險指數"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 w-full rounded-full bg-layer-2 overflow-hidden border border-subtle"
      >
        <div
          className="h-full rounded-full transition-all duration-normal"
          style={{ width: `${clamped}%`, backgroundColor: barColor }}
        />
      </div>
    </div>
  )
}
