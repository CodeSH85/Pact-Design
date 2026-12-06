import { createContext } from 'react'
import { type IconSlot } from '../../icons/index.ts'

export type DisclosureVariant = 'bordered' | 'ghost'
export type DisclosureSize = 'sm' | 'md' | 'lg'
export type DisclosureIconPosition = 'start' | 'end'
export type DisclosurePanelIndent = boolean | 'sm' | 'md' | 'lg'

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
}

export const DisclosureGroupContext = createContext<DisclosureGroupContextValue>({})

export interface DisclosureContextValue {
  size?: DisclosureSize
  iconPosition?: DisclosureIconPosition
  panelIndent?: DisclosurePanelIndent
  hideIcon?: boolean
  icons?: DisclosureIcons
}

export const DisclosureContext = createContext<DisclosureContextValue>({})
