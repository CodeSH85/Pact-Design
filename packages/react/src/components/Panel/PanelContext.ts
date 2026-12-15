import { createContext, type RefObject } from 'react'
import type {
  PanelConstraints,
  PanelGroupCore,
  PanelGroupOrientation,
  PanelLayer,
  PanelPadding
} from '@pact-design/core/panel'

export const PANEL_PANE_MARKER = Symbol.for('pact.panel.pane')
export const PANEL_HANDLE_MARKER = Symbol.for('pact.panel.handle')
export const PANEL_SLOT_MARKER = Symbol.for('pact.panel.slot')

export interface PanelLayerContextValue {
  layer?: PanelLayer
}

export const PanelLayerContext = createContext<PanelLayerContextValue>({})

export interface PanelContentContextValue {
  padding: PanelPadding
}

export const PanelContentContext = createContext<PanelContentContextValue>({
  padding: 'none'
})

export interface PanelPaneSlotContextValue {
  index: number
  id: string
}

export const PanelPaneSlotContext = createContext<PanelPaneSlotContextValue | null>(null)

export interface PanelHandleSlotContextValue {
  handleIndex: number
}

export const PanelHandleSlotContext = createContext<PanelHandleSlotContextValue | null>(null)

export interface PanelGroupContextValue {
  core: PanelGroupCore
  orientation: PanelGroupOrientation
  sizes: readonly number[]
  defaultSizes: readonly number[]
  constraints: readonly PanelConstraints[]
  paneIds: readonly string[]
  handleCount: number
  keyboardResizeBy: number
  containerRef: RefObject<HTMLDivElement | null>
  applySizes: (nextSizes: number[]) => void
  applyResize: (handleIndex: number, deltaPercent: number, baseSizes?: readonly number[]) => void
  applyResetPair: (handleIndex: number) => void
  applyToggleCollapse: (panelIndex: number) => void
  setDraggingHandleIndex: (index: number | null) => void
  draggingHandleIndex: number | null
}

export const PanelGroupContext = createContext<PanelGroupContextValue | null>(null)
