import { useEffect, useRef, useState, type ReactNode } from 'react'
import * as C from '@pact-design/tokens/utils/color.js'
import {
  calculateAPCA,
  calculateContrast,
  getApcaLevel,
  getWcagLevel,
  pickReadableTextColor
} from '@pact-design/tokens/utils/contrast.js'
import { deepCloneJson, isJsonEqual, round } from '@pact-design/tokens/utils/helper.js'
import * as T from '@pact-design/tokens/utils/token.js'
import {
  Button,
  FieldGroup,
  Input,
  SearchField,
  Select,
  SelectHeader,
  SelectItem,
  SelectSection,
  SelectSeparator,
  Slider,
  Tab,
  TabList,
  Tabs,
  ToggleButton,
  Tooltip,
  TooltipTrigger
} from '@pact-design/react'
import { StatusPill, type StatusPillTone } from '../ui/StatusPill'
import {
  RiAlertLine,
  RiEqualizerLine,
  RiLinkM,
  RiResetLeftLine
} from '@remixicon/react'
import type {
  ColorObjectValue,
  DimensionObjectValue,
  ResolvedTokenEntry,
  ThemeMode,
  Token,
  TokenFiles,
  TokenLevel,
  TokenValue
} from '../../types/tokens'

export const CATEGORY_LABELS: Record<string, string> = {
  color: '色彩',
  opacity: '透明度',
  typography: '字體',
  spacing: '間距',
  sizing: '尺寸',
  layout: '版面',
  border: '邊框',
  elevation: '陰影',
  motion: '動態',
  component: '元件'
}

export const CATEGORY_ORDER = Object.keys(CATEGORY_LABELS)
const LEVEL_ORDER = ['global', 'system', 'component']
const STROKE_STYLES = ['solid', 'dashed', 'dotted', 'double', 'groove', 'ridge', 'outset', 'inset']

type OklchTuple = [number, number, number]

function candidatesFor(
  type: string | undefined,
  self: Token,
  hint: string | undefined,
  tokens: Map<string, Token>
): Token[] {
  let list = [...tokens.values()].filter(
    (t) => t.type === type && t.id !== self.id && !T.dependsOnToken(t.id, self.id, tokens)
  )
  const narrow = (pred: (t: Token) => boolean) => {
    const filtered = list.filter(pred)
    if (filtered.length) list = filtered
  }
  if (hint) narrow((t) => t.id.includes(hint))
  else narrow((t) => T.getCategoryFromPath(t.file) === T.getCategoryFromPath(self.file))
  const rank = (t: Token) => (t.path[1] === self.path[1] ? 1 : 0)
  return list.sort((a, b) => rank(a) - rank(b))
}

function setOklchOnNode(node: Token['node'], [L, Cv, H]: OklchTuple): void {
  const comps: OklchTuple = [round(L), round(Math.max(0, Cv)), round(((H % 360) + 360) % 360)]
  const hex = C.oklchToHex(...comps) ?? '#000000'
  const prev = node.$value
  if (typeof prev === 'string') {
    node.$value = hex
  } else {
    const prevColor = prev as Partial<ColorObjectValue>
    node.$value = {
      ...prevColor,
      colorSpace: 'oklch',
      components: comps,
      alpha: prevColor.alpha ?? 1,
      hex
    }
  }
}

function lchGradients(L: number, Cv: number, H: number): Record<'L' | 'C' | 'H', string> {
  const hueStops = Array.from({ length: 13 }, (_, i) => `oklch(${L} ${Cv} ${i * 30})`).join(', ')
  return {
    L: `linear-gradient(to right, oklch(0 ${Cv} ${H}), oklch(0.5 ${Cv} ${H}), oklch(1 ${Cv} ${H}))`,
    C: `linear-gradient(to right, oklch(${L} 0 ${H}), oklch(${L} 0.37 ${H}))`,
    H: `linear-gradient(to right, ${hueStops})`
  }
}

export function apcaTone(cssTier: string): StatusPillTone {
  switch (cssTier) {
    case 'Lc-90':
    case 'Lc-75':
      return 'success'
    case 'Lc-60':
      return 'info'
    case 'Lc-45':
    case 'Lc-30':
      return 'warning'
    default:
      return 'danger'
  }
}

interface AliasSelectProps {
  currentValue: TokenValue
  type: string | undefined
  self: Token
  hint?: string
  label?: string
  tokens: Map<string, Token>
  resolved: Map<string, ResolvedTokenEntry>
  onChange: (val: TokenValue) => void
  onToast: (message: string, isError?: boolean) => void
}

function AliasSelect({
  currentValue,
  type,
  self,
  hint,
  label,
  tokens,
  resolved,
  onChange,
  onToast
}: AliasSelectProps) {
  const ref = T.parseTokenRef(currentValue) || ''
  const list = candidatesFor(type, self, hint, tokens)
  const groups = new Map<string, Token[]>()
  for (const t of list) {
    const parent = t.path.slice(0, -1).join('.')
    const bucket = groups.get(parent)
    if (bucket) {
      bucket.push(t)
    } else {
      groups.set(parent, [t])
    }
  }

  const handleSelect = (nextVal: string) => {
    if (nextVal === '__detach__') {
      const refToken = tokens.get(ref)
      const r: ResolvedTokenEntry = resolved.get(ref) ?? (refToken ? T.tryResolveToken(refToken, tokens) : {})
      if (r.error || r.value === undefined) {
        onToast('引用無法解析，無法轉為自訂值', true)
        return
      }
      onChange(deepCloneJson(r.value))
    } else {
      onChange(`{${nextVal}}`)
    }
  }

  return (
    <Select
      size="xs"
      aria-label={label ?? '選擇引用 token'}
      selectedKey={ref}
      onSelectionChange={(key) => {
        if (key === null) return
        handleSelect(String(key))
      }}
      className="flex-1 min-w-0"
    >
      {ref && !tokens.has(ref) && (
        <SelectItem id={ref} textValue={`{${ref}}（不存在）`}>
          <span className="inline-flex items-center gap-2xs">
            <RiAlertLine className="shrink-0" aria-hidden="true" />
            <span>{`{${ref}}`}（不存在）</span>
          </span>
        </SelectItem>
      )}
      {[...groups.entries()].map(([parent, items]) => (
        <SelectSection key={parent} aria-label={parent}>
          <SelectHeader>{parent}</SelectHeader>
          {items.map((t) => {
            const r = resolved.get(t.id)
            const preview = r?.error ? '⚠' : T.formatTokenValue(type, r?.value)
            const textLabel = `${t.path.at(-1)} — ${preview}`
            return (
              <SelectItem key={t.id} id={t.id} textValue={textLabel}>
                {textLabel}
              </SelectItem>
            )
          })}
        </SelectSection>
      ))}
      <SelectSeparator />
      <SelectItem id="__detach__" textValue="改為自訂值（解除引用）">
        ⤷ 改為自訂值（解除引用）
      </SelectItem>
    </Select>
  )
}

interface DimensionControlProps {
  value: TokenValue
  onChange: (val: TokenValue) => void
  label?: string
}

function DimensionControl({ value, onChange, label }: DimensionControlProps) {
  const parsed = T.parseDimension(value)
  const isObject = Boolean(value && typeof value === 'object' && !Array.isArray(value))
  const num = parsed.value
  const unit = parsed.unit
  const isTime = unit === 'ms' || unit === 's'

  const getBounds = (currentNum: number, currentUnit: string) => {
    const abs = Math.abs(currentNum)
    if (currentUnit === 'ms') return { min: 0, max: Math.max(500, Math.ceil(abs * 2)), step: 5 }
    if (currentUnit === 's') return { min: 0, max: Math.max(1, +(abs * 2).toFixed(2)), step: 0.05 }
    const max = currentUnit === 'px' ? Math.max(16, Math.ceil(abs * 2.5)) : Math.max(0.1, +(abs * 2.5).toFixed(3))
    const step = currentUnit === 'px' ? 1 : max <= 0.5 ? 0.005 : 0.0625
    return { min: currentNum < 0 ? -max : 0, max, step }
  }

  const [bounds, setBounds] = useState(() => getBounds(num, unit))

  const emit = (nextNum: number, nextUnit: string) => {
    if (!isObject || typeof value !== 'object' || value === null) {
      onChange(`${nextNum}${nextUnit}`)
      return
    }
    const record = value as unknown as Record<string, unknown>
    const keys = Object.keys(record)
    onChange(
      Object.fromEntries(
        keys.map((k) => [k, k === 'unit' ? nextUnit : k === 'value' ? nextNum : record[k]])
      ) as unknown as DimensionObjectValue
    )
  }

  const handleUnitChange = (nextUnit: string) => {
    let nextNum = num
    if (unit === 'px' && nextUnit === 'rem') nextNum = +(num / 16).toFixed(4)
    else if (unit === 'rem' && nextUnit === 'px') nextNum = +(num * 16).toFixed(2)
    else if (unit === 'ms' && nextUnit === 's') nextNum = +(num / 1000).toFixed(3)
    else if (unit === 's' && nextUnit === 'ms') nextNum = Math.round(num * 1000)
    setBounds(getBounds(nextNum, nextUnit))
    emit(nextNum, nextUnit)
  }

  const units = isTime ? ['ms', 's'] : ['px', 'rem']
  if (!units.includes(unit)) units.push(unit)

  return (
    <div className="flex flex-wrap items-center gap-2xs">
      {label && <span className="text-caption-sm text-fg-subtle min-w-16 shrink-0">{label}</span>}
      <Slider
        size="sm"
        aria-label={label ?? '數值'}
        minValue={bounds.min}
        maxValue={bounds.max}
        step={bounds.step}
        value={num}
        onChange={(v) => emit(v, unit)}
        onChangeEnd={() => setBounds(getBounds(num, unit))}
        className="flex-1 min-w-12"
      />
      <FieldGroup size="xs" className="w-18 shrink-0">
        <Input
          type="number"
          aria-label={`${label ?? '數值'} 輸入`}
          className="text-mono-xs tabular-nums"
          step={bounds.step}
          value={num}
          onChange={(e) => {
            if (e.target.value === '' || Number.isNaN(Number(e.target.value))) return
            emit(Number(e.target.value), unit)
          }}
          onBlur={() => setBounds(getBounds(num, unit))}
        />
      </FieldGroup>
      <Select
        size="xs"
        aria-label="單位"
        selectedKey={unit}
        onSelectionChange={(key) => {
          if (key === null) return
          handleUnitChange(String(key))
        }}
        className="w-16 shrink-0"
      >
        {units.map((u) => (
          <SelectItem key={u} id={u}>{u}</SelectItem>
        ))}
      </Select>
    </div>
  )
}

interface ColorRawControlProps {
  value: TokenValue
  onChange: (val: TokenValue) => void
  label?: string
}

function ColorRawControl({ value, onChange, label }: ColorRawControlProps) {
  const hex = C.colorValueToHex(value)
  const [textHex, setTextHex] = useState(hex)
  useEffect(() => {
    setTextHex(hex)
  }, [hex])

  const colorObj = value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Partial<ColorObjectValue>)
    : null
  const alpha = colorObj && colorObj.alpha !== undefined ? Number(colorObj.alpha) : 1
  const hasAlpha = Boolean(colorObj && colorObj.alpha !== undefined && colorObj.alpha < 1)

  const emit = (rgbHex: string, nextAlpha = alpha) => {
    const rgb = C.hexToRgb(rgbHex)
    if (!rgb) return
    const normalized = C.rgbToHex(rgb)
    if (typeof value === 'string') {
      onChange(normalized)
      return
    }
    onChange({
      ...(colorObj ?? {}),
      colorSpace: 'oklch',
      components: C.rgbToOklch(rgb),
      alpha: nextAlpha,
      hex: normalized
    })
  }

  return (
    <div className="flex flex-wrap items-center gap-2xs">
      {label && <span className="text-caption-sm text-fg-subtle min-w-16 shrink-0">{label}</span>}
      <input
        type="color"
        className="w-control-xs h-control-xs p-0 border-sm border-default rounded-2xs cursor-pointer bg-transparent shrink-0"
        value={hex}
        onChange={(e) => {
          setTextHex(e.target.value)
          emit(e.target.value)
        }}
      />
      <FieldGroup size="xs" className="w-22 shrink-0">
        <Input
          type="text"
          aria-label="HEX 色碼"
          spellCheck={false}
          className="text-mono-xs"
          value={textHex}
          onChange={(e) => setTextHex(e.target.value)}
          onBlur={() => {
            if (C.hexToRgb(textHex)) {
              emit(textHex)
            } else {
              setTextHex(hex)
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && C.hexToRgb(textHex)) {
              emit(textHex)
            }
          }}
        />
      </FieldGroup>
      {hasAlpha && (
        <>
          <span className="text-caption-sm text-fg-subtle ml-2xs">α</span>
          <Slider
            size="sm"
            aria-label="透明度 Alpha"
            minValue={0}
            maxValue={1}
            step={0.01}
            value={alpha}
            onChange={(v) => emit(hex, v)}
            className="flex-1 min-w-12"
          />
          <FieldGroup size="xs" className="w-16 shrink-0">
            <Input
              type="number"
              aria-label="透明度 Alpha 數值"
              className="text-mono-xs tabular-nums"
              min={0}
              max={1}
              step={0.01}
              value={alpha}
              onChange={(e) => {
                if (e.target.value === '' || Number.isNaN(Number(e.target.value))) return
                emit(hex, Number(e.target.value))
              }}
            />
          </FieldGroup>
        </>
      )}
    </div>
  )
}

interface RawControlProps {
  type: string | undefined
  value: TokenValue
  onChange: (val: TokenValue) => void
  label?: string
}

function RawControl({ type, value, onChange, label }: RawControlProps) {
  if (type === 'color') {
    return <ColorRawControl value={value} onChange={onChange} label={label} />
  }
  if (type === 'dimension' || type === 'duration') {
    return <DimensionControl value={value} onChange={onChange} label={label} />
  }
  if (type === 'number') {
    const n = Number(value)
    const max = Math.max(3, Math.ceil(n * 2))
    return (
      <div className="flex items-center gap-2xs">
        {label && <span className="text-caption-sm text-fg-subtle min-w-16 shrink-0">{label}</span>}
        <Slider
          size="sm"
          aria-label={label ?? '數值'}
          minValue={0}
          maxValue={max}
          step={0.01}
          value={n}
          onChange={(v) => onChange(v)}
          className="flex-1 min-w-12"
        />
        <FieldGroup size="xs" className="w-18 shrink-0">
          <Input
            type="number"
            aria-label={`${label ?? '數值'} 輸入`}
            className="text-mono-xs tabular-nums"
            step={0.01}
            value={n}
            onChange={(e) => {
              if (e.target.value === '' || Number.isNaN(Number(e.target.value))) return
              onChange(Number(e.target.value))
            }}
          />
        </FieldGroup>
      </div>
    )
  }
  if (type === 'fontWeight') {
    const n = Number(value)
    return (
      <div className="flex items-center gap-2xs">
        {label && <span className="text-caption-sm text-fg-subtle min-w-16 shrink-0">{label}</span>}
        <Slider
          size="sm"
          aria-label={label ?? '字重'}
          minValue={100}
          maxValue={900}
          step={50}
          value={n}
          onChange={(v) => onChange(v)}
          className="flex-1 min-w-12"
        />
        <FieldGroup size="xs" className="w-18 shrink-0">
          <Input
            type="number"
            aria-label={`${label ?? '字重'} 輸入`}
            className="text-mono-xs tabular-nums"
            min={100}
            max={900}
            step={50}
            value={n}
            onChange={(e) => {
              if (e.target.value === '' || Number.isNaN(Number(e.target.value))) return
              onChange(Number(e.target.value))
            }}
          />
        </FieldGroup>
      </div>
    )
  }
  if (type === 'fontFamily') {
    const strVal = Array.isArray(value) ? value.join(', ') : String(value ?? '')
    return (
      <div className="flex items-center gap-2xs">
        {label && <span className="text-caption-sm text-fg-subtle min-w-16 shrink-0">{label}</span>}
        <FieldGroup size="xs" className="flex-1 min-w-0">
          <Input
            type="text"
            aria-label={label ?? '字體家族'}
            value={strVal}
            onChange={(e) => {
              const list = e.target.value.split(',').map((s) => s.trim()).filter(Boolean)
              onChange(Array.isArray(value) ? list : list.join(', '))
            }}
          />
        </FieldGroup>
      </div>
    )
  }
  if (type === 'strokeStyle' && typeof value === 'string') {
    return (
      <div className="flex items-center gap-2xs">
        {label && <span className="text-caption-sm text-fg-subtle min-w-16 shrink-0">{label}</span>}
        <Select
          size="xs"
          aria-label={label ?? '線條樣式'}
          selectedKey={value}
          onSelectionChange={(key) => {
            if (key === null) return
            onChange(String(key))
          }}
          className="flex-1 min-w-0"
        >
          {STROKE_STYLES.map((s) => (
            <SelectItem key={s} id={s}>{s}</SelectItem>
          ))}
        </Select>
      </div>
    )
  }

  return <JsonRawControl value={value} onChange={onChange} label={label} />
}

interface JsonRawControlProps {
  value: TokenValue
  onChange: (val: TokenValue) => void
  label?: string
}

function JsonRawControl({ value, onChange, label }: JsonRawControlProps) {
  const [text, setText] = useState(() => JSON.stringify(value))
  const [invalid, setInvalid] = useState(false)

  useEffect(() => {
    setText(JSON.stringify(value))
    setInvalid(false)
  }, [value])

  return (
    <div className="flex flex-wrap items-center gap-2xs">
      {label && <span className="text-caption-sm text-fg-subtle min-w-16 shrink-0">{label}</span>}
      <FieldGroup
        size="xs"
        data-invalid={invalid ? '' : undefined}
        className="flex-1 min-w-0"
      >
        <Input
          type="text"
          aria-label={label ?? 'JSON 值'}
          className="text-mono-xs"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={() => {
            try {
              onChange(JSON.parse(text) as TokenValue)
              setInvalid(false)
            } catch {
              setInvalid(true)
            }
          }}
        />
      </FieldGroup>
    </div>
  )
}

interface RowHeaderProps {
  token: Token
  linkable?: boolean
  isDirty: boolean
  users: string[]
  onLinkToAlias: (token: Token) => void
  onResetToken: (id: string) => void
  onToast: (message: string, isError?: boolean) => void
}

function RowHeader({
  token,
  linkable = true,
  isDirty,
  users,
  onLinkToAlias,
  onResetToken,
  onToast
}: RowHeaderProps) {
  const isAlias = !!T.parseTokenRef(token.node.$value)
  const cssVar = `var(${T.toCssVarName(token.path)})`

  const handleCopy = () => {
    navigator.clipboard?.writeText(cssVar)
    onToast(`已複製 ${cssVar}`)
  }

  return (
    <div className="flex items-center gap-2xs flex-wrap">
      <TooltipTrigger>
        <Button
          variant="ghost"
          color="neutral"
          size="xs"
          onPress={handleCopy}
          className="font-mono font-bold px-2xs"
        >
          {token.path.at(-1)}
        </Button>
        <Tooltip>{`${token.id} · 點擊複製 ${cssVar}`}</Tooltip>
      </TooltipTrigger>
      <StatusPill size="xs">{token.type ?? '?'}</StatusPill>
      {isAlias && <StatusPill tone="info" size="xs">alias</StatusPill>}
      {users.length > 0 && (
        <TooltipTrigger>
          <span
            tabIndex={0}
            className="text-caption-sm text-fg-subtle ml-auto cursor-default"
          >
            被引用 {users.length}
          </span>
          <Tooltip className="whitespace-pre-line">{users.join('\n')}</Tooltip>
        </TooltipTrigger>
      )}
      <div className={`flex items-center gap-3xs ${users.length > 0 ? '' : 'ml-auto'}`}>
        {linkable && !isAlias && token.type !== 'typography' && token.type !== 'shadow' && token.path[1] !== 'global' && (
          <TooltipTrigger>
            <Button
              variant="subtle"
              color="neutral"
              size="xs"
              icon
              aria-label="改為引用其他 token"
              onPress={() => onLinkToAlias(token)}
            >
              <RiLinkM />
            </Button>
            <Tooltip>改為引用其他 token</Tooltip>
          </TooltipTrigger>
        )}
        {isDirty && (
          <TooltipTrigger>
            <Button
              variant="subtle"
              size="xs"
              icon
              aria-label="重設為檔案中的值"
              onPress={() => onResetToken(token.id)}
              className="bg-warning-subtle hover:bg-warning-solid text-fg-warning-strong hover:text-fg-on-solid border-warning-subtle"
            >
              <RiResetLeftLine />
            </Button>
            <Tooltip>重設為檔案中的值</Tooltip>
          </TooltipTrigger>
        )}
      </div>
    </div>
  )
}

interface ResolvedFooterProps {
  token: Token
  resolvedEntry?: ResolvedTokenEntry
  errorMsg?: string
}

function ResolvedFooter({ token, resolvedEntry, errorMsg }: ResolvedFooterProps) {
  const error = resolvedEntry?.error ?? errorMsg
  if (error) {
    return (
      <div className="text-caption-sm text-fg-danger-strong bg-danger-subtle px-2xs py-3xs rounded-2xs border-sm border-danger-subtle">
        ⚠ {error}
      </div>
    )
  }

  const ref = T.parseTokenRef(token.node.$value)
  const text = T.formatTokenValue(token.type, resolvedEntry?.value)

  return (
    <div className="flex items-center gap-2xs text-mono-xs text-fg-subtle truncate">
      {token.type === 'color' && (
        <span
          className="inline-block w-3 h-3 rounded-2xs border-sm border-default shrink-0"
          style={{ background: C.colorValueToCss(resolvedEntry?.value) }}
        />
      )}
      <span className="truncate">{ref ? `{${ref}} → ${text}` : text}</span>
    </div>
  )
}

interface TokenRowProps {
  token: Token
  tokens: Map<string, Token>
  resolved: Map<string, ResolvedTokenEntry>
  errorsById: Map<string, string>
  usage: Map<string, string[]>
  isDirty: boolean
  isFlashed: boolean
  onMutate: () => void
  onLinkToAlias: (token: Token) => void
  onResetToken: (id: string) => void
  onToast: (message: string, isError?: boolean) => void
}

function TokenRow({
  token,
  tokens,
  resolved,
  errorsById,
  usage,
  isDirty,
  isFlashed,
  onMutate,
  onLinkToAlias,
  onResetToken,
  onToast
}: TokenRowProps) {
  const node = token.node
  const setVal = (v: TokenValue) => {
    node.$value = v
    onMutate()
  }

  const compositeProps = token.type === 'typography'
    ? T.TYPOGRAPHY_PROPS
    : token.type === 'shadow'
      ? T.SHADOW_PROPS
      : null

  const users = usage.get(token.id) ?? []
  const resolvedEntry = resolved.get(token.id)
  const errorMsg = errorsById.get(token.id)
  const hasError = !!(resolvedEntry?.error || errorMsg)

  const compositeObj = compositeProps && node.$value && typeof node.$value === 'object' && !Array.isArray(node.$value)
    ? (node.$value as Record<string, TokenValue | undefined>)
    : null

  return (
    <div
      data-id={token.id}
      className={[
        'flex flex-col gap-2xs p-xs rounded-xs border-sm transition-colors duration-fast',
        hasError
          ? 'bg-danger-subtle border-danger-subtle'
          : isFlashed
            ? 'bg-info-subtle border-primary-strong ring-md ring-primary-strong'
            : isDirty
              ? 'bg-muted border-warning-subtle'
              : 'bg-muted border-subtle'
      ].join(' ')}
    >
      <RowHeader
        token={token}
        linkable
        isDirty={isDirty}
        users={users}
        onLinkToAlias={onLinkToAlias}
        onResetToken={onResetToken}
        onToast={onToast}
      />

      {compositeProps && compositeObj ? (
        <div className="flex flex-col gap-2xs">
          {Object.entries(compositeProps).map(([prop, meta]) => {
            const current = compositeObj[prop]
            if (current === undefined) return null
            const setProp = (v: TokenValue) => {
              compositeObj[prop] = v
              onMutate()
            }
            return T.parseTokenRef(current) ? (
              <div key={prop} className="flex items-center gap-2xs">
                <span className="text-caption-sm text-fg-subtle min-w-16 shrink-0">{prop}</span>
                <AliasSelect
                  currentValue={current}
                  type={meta.type}
                  self={token}
                  hint={meta.hint}
                  label={prop}
                  tokens={tokens}
                  resolved={resolved}
                  onChange={setProp}
                  onToast={onToast}
                />
              </div>
            ) : (
              <RawControl
                key={prop}
                type={meta.type}
                value={current}
                onChange={setProp}
                label={prop}
              />
            )
          })}
        </div>
      ) : T.parseTokenRef(node.$value) ? (
        <AliasSelect
          currentValue={node.$value}
          type={token.type}
          self={token}
          tokens={tokens}
          resolved={resolved}
          onChange={setVal}
          onToast={onToast}
        />
      ) : (
        <RawControl
          type={token.type}
          value={node.$value}
          onChange={setVal}
        />
      )}

      <ResolvedFooter
        token={token}
        resolvedEntry={resolvedEntry}
        errorMsg={errorMsg}
      />
    </div>
  )
}

interface ShadeEditorProps {
  token: Token
  resolved: Map<string, ResolvedTokenEntry>
  errorsById: Map<string, string>
  usage: Map<string, string[]>
  isDirty: boolean
  isFlashed: boolean
  onMutate: () => void
  onResetToken: (id: string) => void
  onToast: (message: string, isError?: boolean) => void
}

function ShadeEditor({
  token,
  resolved,
  errorsById,
  usage,
  isDirty,
  isFlashed,
  onMutate,
  onResetToken,
  onToast
}: ShadeEditorProps) {
  const node = token.node
  const [L, Cv, H] = C.colorValueToOklch(node.$value)
  const hex = C.colorValueToHex(node.$value)
  const [hexInput, setHexInput] = useState(hex)

  useEffect(() => {
    setHexInput(hex)
  }, [hex])

  const gradients = lchGradients(L, Cv, H)
  const inGamut = C.oklchToRgb(L, Cv, H).inGamut

  const specs: Array<{ key: 'L' | 'C' | 'H'; min: number; max: number; step: number; val: number }> = [
    { key: 'L', min: 0, max: 1, step: 0.001, val: L },
    { key: 'C', min: 0, max: 0.37, step: 0.001, val: Cv },
    { key: 'H', min: 0, max: 360, step: 0.1, val: H }
  ]

  const updateChannel = (index: number, nextNum: number) => {
    const nextLch: OklchTuple = [L, Cv, H]
    nextLch[index] = nextNum
    setOklchOnNode(node, nextLch)
    onMutate()
  }

  const commitHex = () => {
    const rgb = C.hexToRgb(hexInput)
    if (!rgb) {
      onToast('HEX 格式錯誤', true)
      setHexInput(hex)
      return
    }
    setOklchOnNode(node, C.rgbToOklch(rgb))
    onMutate()
  }

  const users = usage.get(token.id) ?? []
  const resolvedEntry = resolved.get(token.id)
  const errorMsg = errorsById.get(token.id)

  return (
    <div
      data-id={token.id}
      className={[
        'flex flex-col gap-xs p-xs rounded-xs border-sm transition-colors duration-fast',
        isFlashed
          ? 'bg-info-subtle border-primary-strong ring-md ring-primary-strong'
          : isDirty
            ? 'bg-subtle border-warning-subtle'
            : 'bg-subtle border-subtle'
      ].join(' ')}
    >
      <RowHeader
        token={token}
        linkable={false}
        isDirty={isDirty}
        users={users}
        onLinkToAlias={() => {}}
        onResetToken={onResetToken}
        onToast={onToast}
      />

      {specs.map((spec, idx) => (
        <div key={spec.key} className="flex items-center gap-2xs">
          <span className="text-mono-xs font-bold text-fg-muted w-4 shrink-0">
            {spec.key}
          </span>
          <Slider
            size="sm"
            aria-label={`OKLCH ${spec.key}`}
            minValue={spec.min}
            maxValue={spec.max}
            step={spec.step}
            value={spec.val}
            showFill={false}
            trackStyle={{ background: gradients[spec.key] }}
            onChange={(v) => updateChannel(idx, v)}
            className="flex-1 min-w-12"
          />
          <FieldGroup size="xs" className="w-20 shrink-0">
            <Input
              type="number"
              aria-label={`OKLCH ${spec.key} 數值`}
              min={spec.min}
              max={spec.max}
              step={spec.step}
              value={spec.val}
              onChange={(e) => {
                if (e.target.value === '' || Number.isNaN(Number(e.target.value))) return
                updateChannel(idx, Number(e.target.value))
              }}
              className="text-mono-xs tabular-nums"
            />
          </FieldGroup>
        </div>
      ))}

      <div className="flex flex-wrap items-center gap-2xs pt-3xs">
        <span className="text-caption-sm text-fg-subtle">hex</span>
        <FieldGroup size="xs" className="w-24 shrink-0">
          <Input
            type="text"
            aria-label="HEX 色碼"
            spellCheck={false}
            value={hexInput}
            onChange={(e) => setHexInput(e.target.value)}
            onBlur={commitHex}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitHex()
            }}
            className="text-mono-xs"
          />
        </FieldGroup>
        {!inGamut && (
          <StatusPill tone="warning" size="xs">
            <RiAlertLine aria-hidden="true" />
            超出 sRGB 色域，HEX 為裁切後的近似值
          </StatusPill>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2xs">
        {([['#ffffff', 'W'], ['#000000', 'B']] as const).map(([bg, letter]) => {
          const lc = calculateAPCA(node.$value, bg)
          const apca = getApcaLevel(lc)
          const ratio = calculateContrast(node.$value, bg)
          const wcag = getWcagLevel(ratio)
          return (
            <span
              key={letter}
              title={`與 ${bg} 的對比 — APCA: Lc ${lc.toFixed(1)} (${apca.usage}) · WCAG 2.1: ${ratio.toFixed(2)}:1 (${wcag})`}
              className="inline-flex items-center gap-2xs px-2xs py-3xs rounded-2xs bg-muted border-sm border-subtle text-mono-xs"
            >
              <span
                className="inline-flex items-center justify-center w-4 h-4 rounded-2xs font-bold text-caption-sm border-sm border-default"
                style={{ background: bg, color: hex }}
              >
                {letter}
              </span>
              <span>Lc {Math.abs(lc).toFixed(1)}</span>
              <StatusPill tone={apcaTone(apca.css)} size="xs">
                {apca.tier}
              </StatusPill>
              <small className="text-fg-subtle">({ratio.toFixed(2)})</small>
            </span>
          )
        })}
      </div>

      <ResolvedFooter
        token={token}
        resolvedEntry={resolvedEntry}
        errorMsg={errorMsg}
      />
    </div>
  )
}

interface PaletteBatchToolsProps {
  list: Token[]
  onMutate: () => void
}

function PaletteBatchTools({ list, onMutate }: PaletteBatchToolsProps) {
  const snapshotRef = useRef<OklchTuple[] | null>(null)
  const [hueDelta, setHueDelta] = useState(0)
  const [chromaMult, setChromaMult] = useState(1)
  const [lightDelta, setLightDelta] = useState(0)

  const applyBatch = (amount: number, transformFn: (lch: OklchTuple, k: number) => OklchTuple) => {
    if (!snapshotRef.current) {
      snapshotRef.current = list.map((t) => C.colorValueToOklch(t.node.$value))
    }
    const snapshot = snapshotRef.current
    list.forEach((t, i) => {
      setOklchOnNode(t.node, transformFn(snapshot[i], amount))
    })
    onMutate()
  }

  const releaseBatch = (resetFn: () => void) => {
    snapshotRef.current = null
    resetFn()
  }

  return (
    <div className="flex flex-col gap-2xs p-xs rounded-xs bg-subtle border-sm border-subtle">
      <div className="flex items-center gap-2xs">
        <span className="text-caption-sm text-fg-subtle w-24 shrink-0">Hue 位移</span>
        <Slider
          size="sm"
          aria-label="Hue 位移"
          minValue={-60}
          maxValue={60}
          step={1}
          value={hueDelta}
          fillOffset={0}
          onChange={(val) => {
            setHueDelta(val)
            applyBatch(val, ([L, Cv, H], d) => [L, Cv, H + d])
          }}
          onChangeEnd={() => releaseBatch(() => setHueDelta(0))}
          className="flex-1 min-w-0"
        />
        <code className="text-mono-xs text-fg w-12 text-right">
          {hueDelta === 0 ? '' : hueDelta > 0 ? `+${hueDelta}` : hueDelta}
        </code>
      </div>

      <div className="flex items-center gap-2xs">
        <span className="text-caption-sm text-fg-subtle w-24 shrink-0">Chroma 倍率</span>
        <Slider
          size="sm"
          aria-label="Chroma 倍率"
          minValue={0}
          maxValue={2}
          step={0.01}
          value={chromaMult}
          fillOffset={1}
          onChange={(val) => {
            setChromaMult(val)
            applyBatch(val, ([L, Cv, H], k) => [L, Cv * k, H])
          }}
          onChangeEnd={() => releaseBatch(() => setChromaMult(1))}
          className="flex-1 min-w-0"
        />
        <code className="text-mono-xs text-fg w-12 text-right">
          {chromaMult === 1 ? '' : `${chromaMult}x`}
        </code>
      </div>

      <div className="flex items-center gap-2xs">
        <span className="text-caption-sm text-fg-subtle w-24 shrink-0">Lightness 位移</span>
        <Slider
          size="sm"
          aria-label="Lightness 位移"
          minValue={-0.1}
          maxValue={0.1}
          step={0.005}
          value={lightDelta}
          fillOffset={0}
          onChange={(val) => {
            setLightDelta(val)
            applyBatch(val, ([L, Cv, H], d) => [Math.min(1, Math.max(0, L + d)), Cv, H])
          }}
          onChangeEnd={() => releaseBatch(() => setLightDelta(0))}
          className="flex-1 min-w-0"
        />
        <code className="text-mono-xs text-fg w-12 text-right">
          {lightDelta === 0 ? '' : lightDelta > 0 ? `+${lightDelta}` : lightDelta}
        </code>
      </div>

      <small className="text-caption-sm text-fg-subtle">
        放開滑桿後會套用並歸零，可重複微調整組色階
      </small>
    </div>
  )
}

interface PaletteWidgetProps {
  parentId: string
  list: Token[]
  resolved: Map<string, ResolvedTokenEntry>
  errorsById: Map<string, string>
  usage: Map<string, string[]>
  selectedShadeId?: string
  showTools: boolean
  flashedId: string | null
  isTokenDirty: (id: string) => boolean
  onSelectShade: (parentId: string, tokenId: string) => void
  onToggleTools: (parentId: string) => void
  onMutate: () => void
  onResetToken: (id: string) => void
  onToast: (message: string, isError?: boolean) => void
}

function PaletteWidget({
  parentId,
  list,
  resolved,
  errorsById,
  usage,
  selectedShadeId,
  showTools,
  flashedId,
  isTokenDirty,
  onSelectShade,
  onToggleTools,
  onMutate,
  onResetToken,
  onToast
}: PaletteWidgetProps) {
  const activeId = selectedShadeId && list.some((t) => t.id === selectedShadeId)
    ? selectedShadeId
    : list[Math.floor((list.length - 1) / 2)].id

  const activeToken = list.find((t) => t.id === activeId) ?? list[0]
  const usageCount = list.reduce((n, t) => n + (usage.get(t.id)?.length ?? 0), 0)

  return (
    <div
      data-palette={parentId}
      className="flex flex-col gap-xs p-xs rounded-xs bg-muted border-sm border-default"
    >
      <div className="flex flex-wrap items-center justify-between gap-xs">
        <strong className="text-label-sm text-fg">
          {parentId.split('.').slice(1).join('.')}
        </strong>
        {usageCount > 0 && (
          <span className="text-caption-sm text-fg-subtle">
            被引用 {usageCount} 次
          </span>
        )}
        <ToggleButton
          variant="subtle"
          color="neutral"
          size="xs"
          isSelected={showTools}
          onChange={() => onToggleTools(parentId)}
          className="ml-auto"
        >
          <RiEqualizerLine />
          整組調整
        </ToggleButton>
      </div>

      <div className="grid grid-cols-6 sm:grid-cols-12 gap-3xs">
        {list.map((t) => {
          const isSelected = t.id === activeId
          const dirty = isTokenDirty(t.id)
          const fg = pickReadableTextColor(resolved.get(t.id)?.value)
          return (
            <button
              key={t.id}
              type="button"
              data-swatch={t.id}
              title={t.id}
              onClick={() => onSelectShade(parentId, t.id)}
              style={{
                background: `var(${T.toCssVarName(t.path)})`,
                color: fg
              }}
              className={[
                'relative h-7 rounded-2xs text-mono-xs flex items-center justify-center cursor-pointer border-sm transition-transform',
                isSelected
                  ? 'border-focus ring-sm ring-focus z-docked scale-105 font-bold'
                  : 'border-subtle hover:scale-105'
              ].join(' ')}
            >
              <span>{t.path.at(-1)}</span>
              {dirty && (
                <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-warning-solid" />
              )}
            </button>
          )
        })}
      </div>

      {showTools && (
        <PaletteBatchTools list={list} onMutate={onMutate} />
      )}

      <ShadeEditor
        token={activeToken}
        resolved={resolved}
        errorsById={errorsById}
        usage={usage}
        isDirty={isTokenDirty(activeToken.id)}
        isFlashed={flashedId === activeToken.id}
        onMutate={onMutate}
        onResetToken={onResetToken}
        onToast={onToast}
      />
    </div>
  )
}

export interface TokenEditorProps {
  files: TokenFiles
  tokens: Map<string, Token>
  originalTokens: Map<string, Token>
  resolved: Map<string, ResolvedTokenEntry>
  errorsById: Map<string, string>
  usage: Map<string, string[]>
  theme: ThemeMode
  category: string
  query: string
  level: TokenLevel
  selectedShade: Record<string, string>
  paletteTools: Set<string>
  dirtyFilesList: string[]
  flashedId: string | null
  onSelectCategory: (cat: string) => void
  onQueryChange: (query: string) => void
  onLevelChange: (level: TokenLevel) => void
  onSelectShade: (parentId: string, tokenId: string) => void
  onTogglePaletteTools: (parentId: string) => void
  onMutate: () => void
  onToast: (message: string, isError?: boolean) => void
}

function alphaOf(value: TokenValue): number {
  if (typeof value === 'object' && value !== null && !Array.isArray(value) && 'alpha' in value) {
    return typeof value.alpha === 'number' ? value.alpha : 1
  }
  return 1
}

export function TokenEditor({
  files,
  tokens,
  originalTokens,
  resolved,
  errorsById,
  usage,
  theme,
  category,
  query,
  level,
  selectedShade,
  paletteTools,
  dirtyFilesList,
  flashedId,
  onSelectCategory,
  onQueryChange,
  onLevelChange,
  onSelectShade,
  onTogglePaletteTools,
  onMutate,
  onToast
}: TokenEditorProps) {
  const categories = [...new Set(Object.keys(files).map(T.getCategoryFromPath))].sort((a, b) => {
    const ia = CATEGORY_ORDER.indexOf(a)
    const ib = CATEGORY_ORDER.indexOf(b)
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b)
  })

  const activeCategory = category ?? categories[0]
  const dirtyCategories = new Set(dirtyFilesList.map(T.getCategoryFromPath))

  const isTokenDirty = (id: string): boolean => {
    const cur = tokens.get(id)
    const orig = originalTokens.get(id)
    return !orig || !cur || !isJsonEqual(cur.node.$value, orig.node.$value)
  }

  const handleLinkToAlias = (token: Token) => {
    const list = candidatesFor(token.type, token, undefined, tokens)
    if (!list.length) {
      onToast('沒有可引用的同類型 token', true)
      return
    }
    const current = resolved.get(token.id)?.value
    const match = list.find((t) => isJsonEqual(resolved.get(t.id)?.value, current)) ?? list[0]
    token.node.$value = `{${match.id}}`
    onMutate()
  }

  const handleResetToken = (id: string) => {
    const orig = originalTokens.get(id)
    const cur = tokens.get(id)
    if (!orig || !cur) return
    cur.node.$value = deepCloneJson(orig.node.$value)
    onMutate()
  }

  const matchesQuery = (token: Token): boolean => {
    if (!query) return true
    const q = query.toLowerCase()
    return token.id.toLowerCase().includes(q) || T.toCssVarName(token.path).includes(q)
  }

  const matchingFiles = Object.keys(files)
    .filter((f) => T.getCategoryFromPath(f) === activeCategory && (!T.getThemeFromPath(f) || T.getThemeFromPath(f) === theme))
    .sort((a, b) => {
      const ia = LEVEL_ORDER.indexOf(T.getTierFromPath(a) ?? '')
      const ib = LEVEL_ORDER.indexOf(T.getTierFromPath(b) ?? '')
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b)
    })

  const fileSections: ReactNode[] = []
  for (const file of matchingFiles) {
    if (level !== 'all' && T.getTierFromPath(file) !== level) continue
    const fileTokens = [...tokens.values()].filter((t) => t.file === file)
    const groups = new Map<string, Token[]>()
    for (const t of fileTokens) {
      const parent = t.path.slice(0, -1).join('.')
      const bucket = groups.get(parent)
      if (bucket) {
        bucket.push(t)
      } else {
        groups.set(parent, [t])
      }
    }

    const groupBlocks: ReactNode[] = []
    for (const [parent, list] of groups) {
      const visible = list.filter(matchesQuery)
      if (!visible.length) continue
      const isPalette =
        list.length >= 3 &&
        list.every((t) => t.type === 'color' && !T.parseTokenRef(t.node.$value) && alphaOf(t.node.$value) === 1)

      if (isPalette) {
        const shadeId = visible.length === 1 ? (selectedShade[parent] ?? visible[0].id) : selectedShade[parent]
        groupBlocks.push(
          <PaletteWidget
            key={parent}
            parentId={parent}
            list={list}
            resolved={resolved}
            errorsById={errorsById}
            usage={usage}
            selectedShadeId={shadeId}
            showTools={paletteTools.has(parent)}
            flashedId={flashedId}
            isTokenDirty={isTokenDirty}
            onSelectShade={onSelectShade}
            onToggleTools={onTogglePaletteTools}
            onMutate={onMutate}
            onResetToken={handleResetToken}
            onToast={onToast}
          />
        )
      } else {
        groupBlocks.push(
          <div key={parent} className="flex flex-col gap-2xs">
            <div className="text-label-xs text-fg-muted uppercase tracking-wider pt-2xs">
              {parent.split('.').slice(1).join('.') || parent}
            </div>
            {visible.map((t) => (
              <TokenRow
                key={t.id}
                token={t}
                tokens={tokens}
                resolved={resolved}
                errorsById={errorsById}
                usage={usage}
                isDirty={isTokenDirty(t.id)}
                isFlashed={flashedId === t.id}
                onMutate={onMutate}
                onLinkToAlias={handleLinkToAlias}
                onResetToken={handleResetToken}
                onToast={onToast}
              />
            ))}
          </div>
        )
      }
    }

    if (groupBlocks.length > 0) {
      const themeTag = T.getThemeFromPath(file) ? ` · ${T.getThemeFromPath(file)}` : ''
      const fileLevel = T.getTierFromPath(file)
      const sectionLabel =
        fileLevel === 'component' ? `component · ${T.getFileStem(file)}` : fileLevel
      fileSections.push(
        <section key={file} className="flex flex-col gap-xs">
          <div className="flex flex-wrap items-center justify-between gap-2xs px-xs py-2xs rounded-2xs bg-muted border-sm border-default">
            <h3 className="text-label-sm text-fg m-0">
              {sectionLabel}{themeTag}
            </h3>
            <code className="text-mono-xs text-fg-subtle truncate max-w-full">{file}</code>
          </div>
          <div className="flex flex-col gap-xs">
            {groupBlocks}
          </div>
        </section>
      )
    }
  }

  return (
    <aside className="flex flex-col flex-1 lg:flex-none w-full lg:w-80 xl:w-96 shrink-0 bg-subtle lg:border-r border-default min-h-0 overflow-hidden">
      {/* Category Tabs */}
      <Tabs
        variant="pill"
        size="sm"
        selectedKey={activeCategory}
        onSelectionChange={(key) => onSelectCategory(String(key))}
        className="shrink-0"
      >
        <TabList
          aria-label="Token Categories"
          className="flex flex-nowrap overflow-x-auto lg:flex-wrap gap-3xs p-xs bg-muted border-b border-default w-full"
        >
          {categories.map((cat) => {
            const count = [...tokens.values()].filter((t) => T.getCategoryFromPath(t.file) === cat).length
            const hasDirty = dirtyCategories.has(cat)
            return (
              <Tab
                key={cat}
                id={cat}
                className="shrink-0 px-xs gap-2xs rounded-2xs border-sm border-subtle bg-subtle data-[selected]:border-primary-strong"
              >
                {({ isSelected }) => (
                  <>
                    <span>{CATEGORY_LABELS[cat] ?? cat}</span>
                    <span className={`text-mono-xs ${isSelected ? 'text-fg-on-solid opacity-80' : 'text-fg-subtle'}`}>
                      {count}
                    </span>
                    {hasDirty && (
                      <span className="w-1.5 h-1.5 rounded-full bg-warning-solid" />
                    )}
                  </>
                )}
              </Tab>
            )
          })}
        </TabList>
      </Tabs>

      {/* Search & Level Filter */}
      <div className="flex items-center gap-2xs p-xs border-b border-default bg-subtle shrink-0">
        <SearchField
          size="sm"
          aria-label="搜尋 token"
          placeholder="搜尋 token，例如 blue.500、radius"
          value={query}
          onChange={onQueryChange}
          className="flex-1 min-w-0"
        />
        <Select
          size="sm"
          aria-label="Token 層級"
          selectedKey={level}
          onSelectionChange={(key) => {
            const next = String(key)
            if (next === 'all' || next === 'global' || next === 'system' || next === 'component') {
              onLevelChange(next)
            }
          }}
          className="w-28 shrink-0"
        >
          <SelectItem id="all">全部層級</SelectItem>
          <SelectItem id="global">Global</SelectItem>
          <SelectItem id="system">System</SelectItem>
        </Select>
      </div>

      {/* Editor Body */}
      <div id="playground-editor-body" className="flex-1 min-h-0 overflow-y-auto p-xs flex flex-col gap-md">
        {fileSections.length > 0 ? (
          fileSections
        ) : (
          <div className="p-lg text-center text-body-sm text-fg-subtle">
            {query ? `找不到符合「${query}」的 token` : '這個分類沒有 token'}
          </div>
        )}
      </div>
    </aside>
  )
}
