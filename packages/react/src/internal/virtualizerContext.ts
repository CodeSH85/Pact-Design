import { createContext } from 'react'
import { type VirtualLayoutOptions, type VirtualLayoutPreset } from '@pact-design/core/virtualizer'

export interface PactVirtualizerContextValue {
  layout: VirtualLayoutPreset
  layoutOptions?: VirtualLayoutOptions
  observeItemSize?: boolean
}

export const PactVirtualizerContext = createContext<PactVirtualizerContextValue | null>(null)
