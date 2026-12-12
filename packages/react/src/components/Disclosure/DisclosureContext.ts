import { createContext } from 'react'
import {
  type DisclosureIconPosition,
  type DisclosureIds,
  type DisclosurePanelIndent,
  type DisclosureSize,
  type DisclosureVariant
} from '@pact-design/core/disclosure'
import { type IconSlot } from '../../icons/index.ts'

export type {
  DisclosureIconPosition,
  DisclosurePanelIndent,
  DisclosureSize,
  DisclosureVariant
}

export interface DisclosureIcons {
  chevron?: IconSlot
}

export interface DisclosureGroupContextValue {
  variant?: DisclosureVariant
  size?: DisclosureSize
  iconPosition?: DisclosureIconPosition
  panelIndent?: DisclosurePanelIndent
  hideIcon?: boolean
  icons?: DisclosureIcons
  isGrouped?: boolean
  disabled?: boolean
  isItemExpanded?: (id: string) => boolean
  toggleItem?: (id: string) => void
}

export const DisclosureGroupContext = createContext<DisclosureGroupContextValue>({})

export interface DisclosureContextValue {
  ids?: DisclosureIds
  open: boolean
  disabled: boolean
  toggle: () => void
  size?: DisclosureSize
  iconPosition?: DisclosureIconPosition
  panelIndent?: DisclosurePanelIndent
  hideIcon?: boolean
  icons?: DisclosureIcons
}

export const DisclosureContext = createContext<DisclosureContextValue>({
  open: false,
  disabled: false,
  toggle: () => {}
})
