import {
  createContext,
  useContext,
  useId,
  useMemo,
  useRef,
  type ChangeEvent,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type OutputHTMLAttributes,
  type PointerEvent,
  type ReactNode
} from 'react'
import { clsx } from 'clsx'
import { getDirection } from '@pact-design/core/kernel'
import {
  computeSliderFillRange,
  createSliderCore,
  createSliderIds,
  findClosestThumbIndex,
  getSliderRootProps,
  getSliderThumbProps,
  getSliderTrackProps,
  normalizeSliderValues,
  percentToValue,
  resolveSliderKeyValue,
  updateThumbValue,
  valueToPercent,
  type SliderCore,
  type SliderIds,
  type SliderOrientation,
  type SliderSize
} from '@pact-design/core/slider'
import { useCoreStore, VISUALLY_HIDDEN_STYLE } from '../../internal/index.ts'
import { usePactConfig } from '../../provider/index.ts'

export type { SliderOrientation, SliderSize }

interface SliderContextValue {
  ids: SliderIds
  values: readonly number[]
  min: number
  max: number
  step: number
  orientation: SliderOrientation
  disabled: boolean
  draggingIndex: number | null
  hasLabel: boolean
  hasDescription: boolean
  name?: string
  formatOptions?: Intl.NumberFormatOptions
  ariaLabel?: string
  setThumbValue: (index: number, nextValue: number, commit?: boolean) => void
  startDrag: (index: number) => void
  endDrag: () => void
}

const SliderContext = createContext<SliderContextValue | null>(null)

function useSliderContext(component: string): SliderContextValue {
  const ctx = useContext(SliderContext)
  if (!ctx) {
    throw new Error(`${component} must be rendered inside a Slider`)
  }
  return ctx
}

export interface SliderTrackProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode
}

export function SliderTrack({
  className,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onLostPointerCapture,
  children,
  ...props
}: SliderTrackProps) {
  const ctx = useSliderContext('SliderTrack')
  const trackRef = useRef<HTMLDivElement>(null)
  const activeThumbRef = useRef<number | null>(null)

  const getValueFromPointer = (clientX: number, clientY: number): number => {
    const el = trackRef.current
    if (!el) return ctx.min
    const rect = el.getBoundingClientRect()
    let percent: number
    if (ctx.orientation === 'vertical') {
      percent = rect.height > 0 ? ((rect.bottom - clientY) / rect.height) * 100 : 0
    } else {
      const dir = getDirection(el)
      const ratio = rect.width > 0 ? (clientX - rect.left) / rect.width : 0
      percent = (dir === 'rtl' ? 1 - ratio : ratio) * 100
    }
    return percentToValue(percent, ctx.min, ctx.max, ctx.step)
  }

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    onPointerDown?.(event)
    if (event.defaultPrevented || ctx.disabled || event.button !== 0) return

    const targetVal = getValueFromPointer(event.clientX, event.clientY)
    const thumbIndex = findClosestThumbIndex(ctx.values, targetVal)
    activeThumbRef.current = thumbIndex
    ctx.startDrag(thumbIndex)
    ctx.setThumbValue(thumbIndex, targetVal, false)
    event.currentTarget.setPointerCapture?.(event.pointerId)

    const inputs = trackRef.current?.querySelectorAll<HTMLInputElement>('input[type="range"]')
    inputs?.[thumbIndex]?.focus()
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(event)
    if (activeThumbRef.current === null || ctx.disabled) return
    const targetVal = getValueFromPointer(event.clientX, event.clientY)
    ctx.setThumbValue(activeThumbRef.current, targetVal, false)
  }

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    onPointerUp?.(event)
    if (activeThumbRef.current === null) return
    const idx = activeThumbRef.current
    const targetVal = getValueFromPointer(event.clientX, event.clientY)
    activeThumbRef.current = null
    ctx.setThumbValue(idx, targetVal, true)
    ctx.endDrag()
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  const cancelDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (activeThumbRef.current === null) return
    activeThumbRef.current = null
    ctx.endDrag()
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  const handlePointerCancel = (event: PointerEvent<HTMLDivElement>) => {
    onPointerCancel?.(event)
    cancelDrag(event)
  }

  const handleLostPointerCapture = (event: PointerEvent<HTMLDivElement>) => {
    onLostPointerCapture?.(event)
    cancelDrag(event)
  }

  return (
    <div
      ref={trackRef}
      {...getSliderTrackProps({ orientation: ctx.orientation, disabled: ctx.disabled })}
      className={clsx('pd-slider-track', className)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onLostPointerCapture={handleLostPointerCapture}
      {...props}
    >
      {children}
    </div>
  )
}

export interface SliderFillProps extends HTMLAttributes<HTMLDivElement> {
  offset?: number
}

export function SliderFill({ offset, className, style, ...props }: SliderFillProps) {
  const ctx = useSliderContext('SliderFill')
  const { startPercent, sizePercent } = computeSliderFillRange(
    ctx.values,
    ctx.min,
    ctx.max,
    offset
  )

  const positionStyle: CSSProperties = ctx.orientation === 'vertical'
    ? {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: `${startPercent}%`,
      height: `${sizePercent}%`
    }
    : {
      position: 'absolute',
      top: 0,
      bottom: 0,
      insetInlineStart: `${startPercent}%`,
      width: `${sizePercent}%`
    }

  return (
    <div
      data-orientation={ctx.orientation}
      className={clsx('pd-slider-fill', className)}
      style={{ ...positionStyle, ...style }}
      {...props}
    />
  )
}

export interface SliderThumbProps extends HTMLAttributes<HTMLDivElement> {
  index?: number
  name?: string
  'aria-label'?: string
}

export function SliderThumb({
  index = 0,
  name,
  'aria-label': thumbAriaLabel,
  className,
  style,
  ...props
}: SliderThumbProps) {
  const ctx = useSliderContext('SliderThumb')
  const thumbRef = useRef<HTMLDivElement>(null)
  const currentValue = ctx.values[index] ?? ctx.min
  const percent = valueToPercent(currentValue, ctx.min, ctx.max)
  const isDragging = ctx.draggingIndex === index

  const positionStyle: CSSProperties = ctx.orientation === 'vertical'
    ? {
      position: 'absolute',
      bottom: `${percent}%`,
      transform: 'translate(-50%, 50%)'
    }
    : {
      position: 'absolute',
      insetInlineStart: `${percent}%`,
      transform: 'translate(calc(-50% * var(--pd-dir, 1)), -50%)'
    }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (ctx.disabled) return
    const nextValue = resolveSliderKeyValue({
      current: currentValue,
      key: event.key,
      min: ctx.min,
      max: ctx.max,
      step: ctx.step,
      orientation: ctx.orientation,
      dir: getDirection(thumbRef.current)
    })
    if (nextValue !== null) {
      event.preventDefault()
      ctx.setThumbValue(index, nextValue, true)
    }
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (ctx.disabled) return
    ctx.setThumbValue(index, Number(event.target.value), true)
  }

  return (
    <div
      ref={thumbRef}
      {...getSliderThumbProps({
        orientation: ctx.orientation,
        dragging: isDragging,
        disabled: ctx.disabled
      })}
      className={clsx('pd-slider-thumb', className)}
      style={{ ...positionStyle, ...style }}
      {...props}
    >
      <input
        type="range"
        min={ctx.min}
        max={ctx.max}
        step={ctx.step}
        value={currentValue}
        disabled={ctx.disabled}
        name={name ?? ctx.name}
        aria-label={thumbAriaLabel ?? (!ctx.hasLabel ? ctx.ariaLabel : undefined)}
        aria-labelledby={ctx.hasLabel && !thumbAriaLabel ? ctx.ids.labelId : undefined}
        aria-describedby={ctx.hasDescription ? ctx.ids.descriptionId : undefined}
        aria-orientation={ctx.orientation}
        aria-valuemin={ctx.min}
        aria-valuemax={ctx.max}
        aria-valuenow={currentValue}
        style={VISUALLY_HIDDEN_STYLE}
        onKeyDown={handleKeyDown}
        onChange={handleChange}
      />
    </div>
  )
}

export interface SliderOutputProps extends Omit<OutputHTMLAttributes<HTMLOutputElement>, 'children'> {
  children?: ReactNode | ((values: readonly number[]) => ReactNode)
}

export function SliderOutput({ className, children, ...props }: SliderOutputProps) {
  const ctx = useSliderContext('SliderOutput')
  const { locale } = usePactConfig()
  const formatter = useMemo(
    () => (ctx.formatOptions ? new Intl.NumberFormat(locale, ctx.formatOptions) : null),
    [locale, ctx.formatOptions]
  )
  const formatNum = (val: number) => (formatter ? formatter.format(val) : String(val))
  const content = typeof children === 'function'
    ? children(ctx.values)
    : children !== undefined
      ? children
      : ctx.values.map(formatNum).join(' – ')

  return (
    <output className={clsx('pd-slider-output', className)} {...props}>
      {content}
    </output>
  )
}

export interface SliderProps<T extends number | number[] = number>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'children'> {
  value?: T
  defaultValue?: T
  onValueChange?: (value: T) => void
  onValueCommit?: (value: T) => void
  min?: number
  max?: number
  step?: number
  orientation?: SliderOrientation
  disabled?: boolean
  name?: string
  formatOptions?: Intl.NumberFormatOptions
  label?: ReactNode
  description?: ReactNode
  size?: SliderSize
  showValue?: boolean
  showFill?: boolean
  fillOffset?: number
  trackClassName?: string
  trackStyle?: CSSProperties
  children?: ReactNode
}

export function Slider<T extends number | number[] = number>({
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step = 1,
  orientation = 'horizontal',
  disabled = false,
  name,
  formatOptions,
  label,
  description,
  size = 'md',
  showValue = false,
  showFill = true,
  fillOffset,
  trackClassName,
  trackStyle,
  className,
  'aria-label': ariaLabel,
  children,
  ...props
}: SliderProps<T>) {
  const baseId = useId()
  const ids = useMemo(() => createSliderIds(baseId), [baseId])
  const isRange = Array.isArray(value ?? defaultValue)
  const initialValues = normalizeSliderValues(defaultValue ?? min, min, max, step)

  const coreRef = useRef<SliderCore | null>(null)
  if (!coreRef.current) {
    coreRef.current = createSliderCore(initialValues)
  }
  const coreState = useCoreStore(coreRef.current.store)
  const isControlled = value !== undefined
  const currentValues = isControlled
    ? normalizeSliderValues(value, min, max, step)
    : coreState.values

  const emit = (nextValues: number[], commit: boolean) => {
    const payload = (isRange ? nextValues : nextValues[0]) as T
    onValueChange?.(payload)
    if (commit) {
      onValueCommit?.(payload)
    }
  }

  const setThumbValue = (index: number, nextValue: number, commit = false) => {
    if (disabled) return
    const nextValues = updateThumbValue(currentValues, index, nextValue, min, max, step)
    if (!isControlled) {
      coreRef.current?.setValues(nextValues)
    }
    emit(nextValues, commit)
  }

  const startDrag = (index: number) => {
    coreRef.current?.setDraggingIndex(index)
  }

  const endDrag = () => {
    coreRef.current?.setDraggingIndex(null)
  }

  return (
    <SliderContext.Provider
      value={{
        ids,
        values: currentValues,
        min,
        max,
        step,
        orientation,
        disabled,
        draggingIndex: coreState.draggingIndex,
        hasLabel: Boolean(label),
        hasDescription: Boolean(description),
        name,
        formatOptions,
        ariaLabel,
        setThumbValue,
        startDrag,
        endDrag
      }}
    >
      <div
        {...getSliderRootProps({ size, orientation, disabled })}
        className={clsx('pd-slider', className)}
        {...props}
      >
        {children !== undefined ? (
          children
        ) : (
          <>
            {(label || showValue) && (
              <div className="pd-slider-header">
                {label && (
                  <span id={ids.labelId} className="pd-field-label">
                    {label}
                  </span>
                )}
                {showValue && <SliderOutput />}
              </div>
            )}

            <SliderTrack className={trackClassName} style={trackStyle}>
              {showFill && <SliderFill offset={fillOffset} />}
              {currentValues.map((_, idx) => (
                <SliderThumb key={idx} index={idx} />
              ))}
            </SliderTrack>

            {description && (
              <span id={ids.descriptionId} className="pd-field-description">
                {description}
              </span>
            )}
          </>
        )}
      </div>
    </SliderContext.Provider>
  )
}

export default Slider
