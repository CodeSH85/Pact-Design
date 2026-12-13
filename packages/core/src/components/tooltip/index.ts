import { dataAttrs } from '../../kernel/dom.ts'
import { type FloatingPlacement, type FloatingSide } from '../../kernel/popper.ts'
import { createStore, type CoreStore } from '../../kernel/store.ts'

export type TooltipPlacement = FloatingPlacement

export interface TooltipGroup {
  isWarm: () => boolean
  markOpen: (id: string) => void
  markClosed: (id: string) => void
}

export function createTooltipGroup(cooldownMs = 500): TooltipGroup {
  let activeId: string | null = null
  let warmUntil = 0

  return {
    isWarm() {
      return activeId !== null || Date.now() < warmUntil
    },
    markOpen(id) {
      activeId = id
      warmUntil = Date.now() + cooldownMs
    },
    markClosed(id) {
      if (activeId === id) {
        activeId = null
        warmUntil = Date.now() + cooldownMs
      }
    }
  }
}

export const defaultTooltipGroup = createTooltipGroup()

export interface TooltipState {
  open: boolean
}

export interface TooltipCoreOptions {
  id: string
  defaultOpen?: boolean
  delay?: number
  closeDelay?: number
  group?: TooltipGroup
  onOpenChange?: (open: boolean) => void
}

export interface TooltipCore {
  store: CoreStore<TooltipState>
  open: (immediate?: boolean) => void
  close: (immediate?: boolean) => void
  setOpen: (nextOpen: boolean) => void
  cleanup: () => void
}

export function createTooltipCore(options: TooltipCoreOptions): TooltipCore {
  const {
    id,
    defaultOpen = false,
    delay = 300,
    closeDelay = 0,
    group = defaultTooltipGroup,
    onOpenChange
  } = options

  const store = createStore<TooltipState>({ open: defaultOpen })
  let openTimer: ReturnType<typeof setTimeout> | null = null
  let closeTimer: ReturnType<typeof setTimeout> | null = null

  const clearTimers = () => {
    if (openTimer !== null) {
      clearTimeout(openTimer)
      openTimer = null
    }
    if (closeTimer !== null) {
      clearTimeout(closeTimer)
      closeTimer = null
    }
  }

  const commit = (nextOpen: boolean) => {
    if (store.getState().open === nextOpen) return
    store.setState({ open: nextOpen })
    if (nextOpen) {
      group.markOpen(id)
    } else {
      group.markClosed(id)
    }
    onOpenChange?.(nextOpen)
  }

  return {
    store,
    setOpen(nextOpen) {
      clearTimers()
      commit(nextOpen)
    },
    open(immediate = false) {
      clearTimers()
      const waitMs = immediate || group.isWarm() ? 0 : delay
      if (waitMs <= 0) {
        commit(true)
        return
      }
      openTimer = setTimeout(() => {
        openTimer = null
        commit(true)
      }, waitMs)
    },
    close(immediate = false) {
      clearTimers()
      const waitMs = immediate ? 0 : closeDelay
      if (waitMs <= 0) {
        commit(false)
        return
      }
      closeTimer = setTimeout(() => {
        closeTimer = null
        commit(false)
      }, waitMs)
    },
    cleanup() {
      clearTimers()
      group.markClosed(id)
    }
  }
}

export function getTooltipTriggerAriaProps(options: {
  tooltipId: string
  open: boolean
}) {
  return {
    'aria-describedby': options.open ? options.tooltipId : undefined
  }
}

export function getTooltipContentProps(options: {
  tooltipId: string
  side: FloatingSide
  entering?: boolean
}) {
  return {
    id: options.tooltipId,
    role: 'tooltip' as const,
    ...dataAttrs({
      placement: options.side,
      entering: options.entering ?? true ? true : undefined
    })
  }
}
