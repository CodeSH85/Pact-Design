import { useMemo, type ReactNode } from 'react'
import {
  resolveVirtualLayoutPreset,
  type VirtualLayoutOptions,
  type VirtualLayoutPreset
} from '@pact-design/core/virtualizer'
import { PactVirtualizerContext } from '../../internal/index.ts'

export type { VirtualLayoutOptions, VirtualLayoutPreset }

export interface VirtualizerProps {
  layout?: VirtualLayoutPreset
  layoutOptions?: VirtualLayoutOptions
  shouldObserveItemSize?: boolean
  children: ReactNode
}

export function resolveVirtualLayout(
  layout: VirtualLayoutPreset = 'list'
): VirtualLayoutPreset {
  return resolveVirtualLayoutPreset(layout)
}

export function Virtualizer({
  layout = 'list',
  layoutOptions,
  shouldObserveItemSize = false,
  children
}: VirtualizerProps) {
  const resolvedLayout = resolveVirtualLayout(layout)
  const ctxValue = useMemo(
    () => ({
      layout: resolvedLayout,
      layoutOptions,
      observeItemSize: shouldObserveItemSize
    }),
    [resolvedLayout, layoutOptions, shouldObserveItemSize]
  )

  return (
    <PactVirtualizerContext.Provider value={ctxValue}>
      {children}
    </PactVirtualizerContext.Provider>
  )
}

export default Virtualizer
