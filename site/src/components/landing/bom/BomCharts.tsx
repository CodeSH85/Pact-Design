import { useId } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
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

export function LifecycleSummary({ parts }: { parts: BomPart[] }) {
  const counts: Record<LifecycleStatus, number> = { active: 0, nrnd: 0, eol: 0, obsolete: 0 }
  for (const part of parts) counts[part.lifecycle] += 1
  const total = parts.length
  const order: LifecycleStatus[] = ['active', 'nrnd', 'eol', 'obsolete']

  return (
    <div className="flex flex-col gap-xs">
      <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-layer-2" aria-hidden="true">
        {order.filter((s) => counts[s] > 0).map((status) => (
          <span
            key={status}
            className="h-full"
            style={{ width: `${(counts[status] / Math.max(total, 1)) * 100}%`, backgroundColor: LIFECYCLE_COLORS[status] }}
          />
        ))}
      </div>
      <dl className="grid grid-cols-2 gap-x-sm gap-y-3xs m-none">
        {order.map((status) => (
          <div key={status} className="flex items-center justify-between gap-2xs text-caption-sm">
            <dt className="inline-flex items-center gap-2xs text-fg-subtle">
              <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: LIFECYCLE_COLORS[status] }} />
              {LIFECYCLE_LABEL[status]}
            </dt>
            <dd className="m-none text-mono-xs text-fg tabular-nums">{counts[status]}</dd>
          </div>
        ))}
      </dl>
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
    return {
      code: node.code,
      label: `${node.code} ${node.name}`,
      cost: Number(cost.toFixed(2))
    }
  })

  return (
    <div className="h-[188px] w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 8, left: -14, bottom: 0 }} >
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
          <RechartsTooltip
            cursor={{ fill: 'var(--pd-system-color-bg-base-hover)' }}
            content={(
              <PactChartTooltip
                formatValue={(val) => `$${Number(val).toFixed(2)}`}
              />
            )}
          />
          <Bar
            yAxisId="cost"
            dataKey="cost"
            name="單板成本"
            fill="var(--pd-system-color-bg-primary-solid)"
            radius={[2, 2, 0, 0]}
            maxBarSize={28}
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
