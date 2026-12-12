import {
  elementScroll,
  measureElement,
  observeElementOffset,
  observeElementRect,
  Virtualizer,
  type Rect,
  type VirtualItem,
  type VirtualizerOptions
} from '@tanstack/virtual-core'
import { createStore, type CoreStore } from '../../kernel/store.ts'

export type { Rect, VirtualItem }

export type VirtualLayoutPreset = 'list' | 'table' | 'grid' | 'waterfall'

export interface VirtualLayoutOptions {
  rowHeight?: number
  estimatedRowHeight?: number
  headingHeight?: number
  estimatedHeadingHeight?: number
  gap?: number
  padding?: number
  overscan?: number
  lanes?: number
  horizontal?: boolean
  initialRect?: Rect
}

export interface VirtualizerSnapshot {
  items: VirtualItem[]
  totalSize: number
  isScrolling: boolean
}

export interface VirtualizerCoreOptions {
  count: number
  getScrollElement: () => HTMLElement | null
  estimateSize: (index: number) => number
  overscan?: number
  gap?: number
  paddingStart?: number
  paddingEnd?: number
  lanes?: number
  horizontal?: boolean
  initialRect?: Rect
  observeItemSize?: boolean
  getItemKey?: (index: number) => string | number
}

export interface VirtualizerCore {
  store: CoreStore<VirtualizerSnapshot>
  instance: Virtualizer<HTMLElement, Element>
  mount: () => () => void
  updateOptions: (options: VirtualizerCoreOptions) => void
  measureElement: (el: Element | null) => void
  scrollToIndex: (index: number, options?: { align?: 'start' | 'center' | 'end' | 'auto' }) => void
}

export function resolveVirtualLayoutPreset(
  layout: VirtualLayoutPreset = 'list'
): VirtualLayoutPreset {
  return layout
}

export function createVirtualizerCore(initialOptions: VirtualizerCoreOptions): VirtualizerCore {
  const buildTanStackOptions = (
    opts: VirtualizerCoreOptions,
    onChange?: (instance: Virtualizer<HTMLElement, Element>) => void
  ): VirtualizerOptions<HTMLElement, Element> => ({
    count: opts.count,
    getScrollElement: opts.getScrollElement,
    estimateSize: opts.estimateSize,
    scrollToFn: elementScroll,
    observeElementRect,
    observeElementOffset,
    measureElement: opts.observeItemSize ? measureElement : undefined,
    overscan: opts.overscan ?? 5,
    gap: opts.gap ?? 0,
    paddingStart: opts.paddingStart ?? 0,
    paddingEnd: opts.paddingEnd ?? 0,
    lanes: opts.lanes ?? 1,
    horizontal: opts.horizontal ?? false,
    initialRect: opts.initialRect ?? { width: 800, height: 400 },
    getItemKey: opts.getItemKey,
    onChange: (inst) => {
      onChange?.(inst)
    }
  })

  const instance = new Virtualizer<HTMLElement, Element>(
    buildTanStackOptions(initialOptions)
  )

  const readSnapshot = (): VirtualizerSnapshot => ({
    items: instance.getVirtualItems(),
    totalSize: instance.getTotalSize(),
    isScrolling: instance.isScrolling
  })

  const store = createStore<VirtualizerSnapshot>(readSnapshot())

  const isSameSnapshot = (a: VirtualizerSnapshot, b: VirtualizerSnapshot): boolean => {
    if (a.totalSize !== b.totalSize || a.isScrolling !== b.isScrolling || a.items.length !== b.items.length) {
      return false
    }
    for (let i = 0; i < a.items.length; i++) {
      const ai = a.items[i]
      const bi = b.items[i]
      if (ai.key !== bi.key || ai.start !== bi.start || ai.size !== bi.size || ai.index !== bi.index) {
        return false
      }
    }
    return true
  }

  const syncSnapshot = () => {
    const next = readSnapshot()
    if (!isSameSnapshot(store.getState(), next)) {
      store.setState(next)
    }
  }

  instance.setOptions(buildTanStackOptions(initialOptions, () => syncSnapshot()))
  instance._willUpdate()
  syncSnapshot()

  return {
    store,
    instance,
    mount() {
      const cleanup = instance._didMount()
      instance._willUpdate()
      syncSnapshot()
      return cleanup
    },
    updateOptions(nextOptions) {
      instance.setOptions(buildTanStackOptions(nextOptions, () => syncSnapshot()))
      instance._willUpdate()
      syncSnapshot()
    },
    measureElement(el) {
      if (el) {
        instance.measureElement(el)
      }
    },
    scrollToIndex(index, options) {
      instance.scrollToIndex(index, options)
    }
  }
}
