import { type ReactNode } from 'react'
import { PactVirtualizerContext } from '../../internal/index.ts'
import {
  GridLayout,
  ListLayout,
  TableLayout,
  Virtualizer as AriaVirtualizer,
  WaterfallLayout,
  type GridLayoutOptions,
  type ListLayoutOptions,
  type TableLayoutProps,
  type VirtualizerProps as AriaVirtualizerProps,
  type WaterfallLayoutOptions
} from 'react-aria-components'

export type VirtualLayoutPreset = 'list' | 'table' | 'grid' | 'waterfall'

export interface VirtualizerListProps {
  layout?: 'list'
  layoutOptions?: ListLayoutOptions
  shouldObserveItemSize?: boolean
  children: ReactNode
}

export interface VirtualizerTableProps {
  layout: 'table'
  layoutOptions?: TableLayoutProps
  shouldObserveItemSize?: boolean
  children: ReactNode
}

export interface VirtualizerGridProps {
  layout: 'grid'
  layoutOptions?: GridLayoutOptions
  shouldObserveItemSize?: boolean
  children: ReactNode
}

export interface VirtualizerWaterfallProps {
  layout: 'waterfall'
  layoutOptions?: WaterfallLayoutOptions
  shouldObserveItemSize?: boolean
  children: ReactNode
}

export type VirtualizerCustomProps<O = unknown> = AriaVirtualizerProps<O>

export type VirtualizerProps<O = unknown> =
  | VirtualizerListProps
  | VirtualizerTableProps
  | VirtualizerGridProps
  | VirtualizerWaterfallProps
  | VirtualizerCustomProps<O>

const PRESET_LAYOUTS: Record<VirtualLayoutPreset, AriaVirtualizerProps<never>['layout']> = {
  list: ListLayout as unknown as AriaVirtualizerProps<never>['layout'],
  table: TableLayout as unknown as AriaVirtualizerProps<never>['layout'],
  grid: GridLayout as unknown as AriaVirtualizerProps<never>['layout'],
  waterfall: WaterfallLayout as unknown as AriaVirtualizerProps<never>['layout']
}

export function resolveVirtualLayout<O>(
  layout: VirtualLayoutPreset | AriaVirtualizerProps<O>['layout'] = 'list'
): AriaVirtualizerProps<O>['layout'] {
  if (typeof layout === 'string') {
    return PRESET_LAYOUTS[layout] as unknown as AriaVirtualizerProps<O>['layout']
  }
  return layout
}

export function Virtualizer<O = unknown>({
  layout = 'list',
  layoutOptions,
  shouldObserveItemSize,
  children
}: VirtualizerProps<O>) {
  const resolvedLayout = resolveVirtualLayout(
    layout as VirtualLayoutPreset | AriaVirtualizerProps<O>['layout']
  )

  return (
    <PactVirtualizerContext.Provider value={true}>
      <AriaVirtualizer
        layout={resolvedLayout}
        layoutOptions={layoutOptions as O}
        shouldObserveItemSize={shouldObserveItemSize}
      >
        {children}
      </AriaVirtualizer>
    </PactVirtualizerContext.Provider>
  )
}

export {
  GridLayout,
  Layout,
  LayoutInfo,
  ListLayout,
  Point,
  Rect,
  Size,
  TableLayout,
  WaterfallLayout,
  type GridLayoutOptions,
  type ListLayoutOptions,
  type TableLayoutProps,
  type WaterfallLayoutOptions
} from 'react-aria-components'

export default Virtualizer
