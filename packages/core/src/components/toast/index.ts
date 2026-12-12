import { createIdFactory, dataAttrs } from '../../kernel/dom.ts'
import { createStore, type CoreStore } from '../../kernel/store.ts'
import { type PactColor, type PactVariant } from '../../utils/clearable.ts'

export type ToastColor = Extract<PactColor, 'neutral' | 'info' | 'success' | 'warning' | 'danger'>
export type ToastVariant = Extract<PactVariant, 'subtle' | 'solid' | 'outline'>
export type ToastPlacement =
  | 'top'
  | 'top-start'
  | 'top-end'
  | 'bottom'
  | 'bottom-start'
  | 'bottom-end'

export interface ToastOptions {
  timeout?: number
  onClose?: () => void
}

export interface QueuedToast<T> {
  key: string
  content: T
  timeout?: number
  onClose?: () => void
}

export interface ToastQueueOptions {
  maxVisibleToasts?: number
  defaultTimeout?: number
}

export interface ToastQueueState<T> {
  visibleToasts: readonly QueuedToast<T>[]
}

interface ActiveTimer {
  timerId: ReturnType<typeof setTimeout> | null
  remainingMs: number
  startedAt: number
}

const nextToastKey = createIdFactory('pd-toast')

export class ToastQueue<T> {
  readonly store: CoreStore<ToastQueueState<T>>
  private readonly maxVisibleToasts: number
  private readonly defaultTimeout: number
  private readonly queue: QueuedToast<T>[] = []
  private readonly timers = new Map<string, ActiveTimer>()
  private paused = false

  constructor(options: ToastQueueOptions = {}) {
    this.maxVisibleToasts = options.maxVisibleToasts ?? 5
    this.defaultTimeout = options.defaultTimeout ?? 5000
    this.store = createStore<ToastQueueState<T>>({ visibleToasts: [] })
  }

  private syncVisible(): void {
    const visible = this.queue.slice(0, this.maxVisibleToasts)
    for (const item of visible) {
      if (!this.timers.has(item.key) && item.timeout && item.timeout > 0) {
        this.startTimer(item.key, item.timeout)
      }
    }
    this.store.setState({ visibleToasts: visible })
  }

  private startTimer(key: string, durationMs: number): void {
    if (this.paused) {
      this.timers.set(key, {
        timerId: null,
        remainingMs: durationMs,
        startedAt: 0
      })
      return
    }
    const timerId = setTimeout(() => {
      this.close(key)
    }, durationMs)
    this.timers.set(key, {
      timerId,
      remainingMs: durationMs,
      startedAt: Date.now()
    })
  }

  private clearTimer(key: string): void {
    const active = this.timers.get(key)
    if (active?.timerId) {
      clearTimeout(active.timerId)
    }
    this.timers.delete(key)
  }

  add(content: T, options?: ToastOptions): string {
    const key = nextToastKey()
    const timeout = options?.timeout ?? this.defaultTimeout
    this.queue.push({
      key,
      content,
      timeout,
      onClose: options?.onClose
    })
    this.syncVisible()
    return key
  }

  close(key: string): void {
    const index = this.queue.findIndex((item) => item.key === key)
    if (index === -1) return
    const [removed] = this.queue.splice(index, 1)
    this.clearTimer(key)
    removed.onClose?.()
    this.syncVisible()
  }

  pauseAll(): void {
    if (this.paused) return
    this.paused = true
    const now = Date.now()
    for (const [key, active] of this.timers.entries()) {
      if (active.timerId) {
        clearTimeout(active.timerId)
        const elapsed = now - active.startedAt
        this.timers.set(key, {
          timerId: null,
          remainingMs: Math.max(0, active.remainingMs - elapsed),
          startedAt: 0
        })
      }
    }
  }

  resumeAll(): void {
    if (!this.paused) return
    this.paused = false
    for (const [key, active] of Array.from(this.timers.entries())) {
      if (active.remainingMs <= 0) {
        this.close(key)
      } else {
        this.startTimer(key, active.remainingMs)
      }
    }
  }

  clear(): void {
    for (const key of Array.from(this.timers.keys())) {
      this.clearTimer(key)
    }
    this.queue.length = 0
    this.store.setState({ visibleToasts: [] })
  }
}

export function getToastRegionProps(options: {
  placement?: ToastPlacement
  label?: string
} = {}) {
  return {
    role: 'region' as const,
    'aria-label': options.label ?? 'Notifications',
    'aria-live': 'polite' as const,
    ...dataAttrs({
      placement: options.placement ?? 'bottom-end'
    })
  }
}

export function getToastItemProps(options: {
  color?: ToastColor
  variant?: ToastVariant
} = {}) {
  const color = options.color ?? 'neutral'
  return {
    role: color === 'danger' ? ('alert' as const) : ('status' as const),
    ...dataAttrs({
      color,
      variant: options.variant ?? 'subtle',
      entering: true
    })
  }
}
