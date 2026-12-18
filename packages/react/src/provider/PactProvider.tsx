import { createContext, useContext, useMemo, type ReactNode, type RefObject } from 'react'

export type PortalContainer =
  | HTMLElement
  | RefObject<HTMLElement | null>
  | (() => HTMLElement | null)
  | null

export interface PactMessages {
  close: string
  clear: string
  previousMonth: string
  nextMonth: string
  calendar: string
  openCalendar: string
  toggleOptions: string
  removeItem: (label: string) => string
  selectItem: string
  expand: string
  collapse: string
  selectAllRows: string
  selectRow: (id: string) => string
  invalidValue: string
  selectPlaceholder: string
  searchPlaceholder: string
  actions: string
  resizePanels: string
}

export const DEFAULT_PACT_MESSAGES: PactMessages = {
  close: 'Close',
  clear: 'Clear',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  calendar: 'Calendar',
  openCalendar: 'Open calendar',
  toggleOptions: 'Toggle options',
  removeItem: (label) => `Remove ${label}`,
  selectItem: 'Select item',
  expand: 'Expand',
  collapse: 'Collapse',
  selectAllRows: 'Select all rows',
  selectRow: (id) => `Select row ${id}`,
  invalidValue: 'Invalid value',
  selectPlaceholder: 'Select an option',
  searchPlaceholder: 'Search...',
  actions: 'Actions',
  resizePanels: 'Resize panels'
}

export interface PactConfig {
  locale?: string
  portalContainer?: PortalContainer
  messages: PactMessages
}

const DEFAULT_PACT_CONFIG: PactConfig = {
  messages: DEFAULT_PACT_MESSAGES
}

const PactContext = createContext<PactConfig>(DEFAULT_PACT_CONFIG)

export interface PactProviderProps {
  locale?: string
  portalContainer?: PortalContainer
  messages?: Partial<PactMessages>
  children?: ReactNode
}

export function PactProvider({
  locale,
  portalContainer,
  messages,
  children
}: PactProviderProps) {
  const parent = useContext(PactContext)
  const resolvedLocale = locale ?? parent.locale
  const resolvedPortalContainer = portalContainer !== undefined ? portalContainer : parent.portalContainer

  const value = useMemo<PactConfig>(
    () => ({
      locale: resolvedLocale,
      portalContainer: resolvedPortalContainer,
      messages: messages ? { ...parent.messages, ...messages } : parent.messages
    }),
    [resolvedLocale, resolvedPortalContainer, messages, parent.messages]
  )

  return <PactContext.Provider value={value}>{children}</PactContext.Provider>
}

export function usePactConfig(): PactConfig {
  return useContext(PactContext)
}

function unwrapPortalContainer(container: PortalContainer | undefined): HTMLElement | null {
  if (!container) return null
  if (typeof container === 'function') return container()
  if (typeof HTMLElement !== 'undefined' && container instanceof HTMLElement) return container
  if (typeof container === 'object' && 'current' in container) return container.current
  return null
}

export function usePortalContainer(explicit?: PortalContainer): HTMLElement | null {
  const { portalContainer } = useContext(PactContext)
  if (typeof document === 'undefined') return null
  const resolved = unwrapPortalContainer(explicit) ?? unwrapPortalContainer(portalContainer)
  return resolved ?? document.body
}
