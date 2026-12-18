import { focusFirst, getTabbableElements, restoreFocus } from './focus.ts'
import { defaultLayerStack, type DismissableLayer } from './layer.ts'

let scrollLockCount = 0
let savedBodyOverflow = ''
let savedBodyPaddingRight = ''

export function lockBodyScroll(): () => void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return () => {}
  }

  if (scrollLockCount === 0) {
    savedBodyOverflow = document.body.style.overflow
    savedBodyPaddingRight = document.body.style.paddingRight
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth
    document.body.style.overflow = 'hidden'
    if (scrollbarWidth > 0) {
      const currentPadding = Number.parseFloat(window.getComputedStyle(document.body).paddingRight) || 0
      document.body.style.paddingRight = `${currentPadding + scrollbarWidth}px`
    }
  }
  scrollLockCount += 1

  let released = false
  return () => {
    if (released) return
    released = true
    scrollLockCount = Math.max(0, scrollLockCount - 1)
    if (scrollLockCount === 0) {
      document.body.style.overflow = savedBodyOverflow
      document.body.style.paddingRight = savedBodyPaddingRight
    }
  }
}

const inertCounts = new WeakMap<HTMLElement, number>()

export function isolateOutsideContent(overlayRoot: HTMLElement | null): () => void {
  if (typeof document === 'undefined' || !overlayRoot) {
    return () => {}
  }

  const marked: HTMLElement[] = []
  for (const child of Array.from(document.body.children)) {
    if (!(child instanceof HTMLElement)) continue
    if (child === overlayRoot || child.contains(overlayRoot)) continue
    if (child.getAttribute('role') === 'region' && child.classList.contains('pd-toast-region')) {
      continue
    }
    const prevCount = inertCounts.get(child) ?? 0
    if (prevCount === 0 && !child.inert) {
      child.inert = true
      inertCounts.set(child, 1)
      marked.push(child)
    } else if (prevCount > 0) {
      inertCounts.set(child, prevCount + 1)
      marked.push(child)
    }
  }

  let released = false
  return () => {
    if (released) return
    released = true
    for (const el of marked) {
      const nextCount = Math.max(0, (inertCounts.get(el) ?? 1) - 1)
      inertCounts.set(el, nextCount)
      if (nextCount === 0) {
        el.inert = false
      }
    }
  }
}

const focusTrapStack: symbol[] = []

export function trapFocus(container: HTMLElement | null): () => void {
  if (typeof document === 'undefined' || !container) {
    return () => {}
  }

  const previouslyFocused = document.activeElement
  const trapId = Symbol('focus-trap')
  focusTrapStack.push(trapId)

  if (!container.contains(previouslyFocused)) {
    if (!focusFirst(container)) {
      container.focus()
    }
  }

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Tab') return
    // Only the topmost active focus trap handles Tab in nested modals/sheets
    if (focusTrapStack[focusTrapStack.length - 1] !== trapId) return

    const active = document.activeElement
    // Allow Tab navigation inside a portaled overlay (e.g. Popover/Select/Menu) layered above this modal
    if (!container.contains(active) && defaultLayerStack.contains(active)) {
      return
    }

    const tabbable = getTabbableElements(container)
    if (tabbable.length === 0) {
      event.preventDefault()
      container.focus()
      return
    }

    const first = tabbable[0]
    const last = tabbable[tabbable.length - 1]

    if (event.shiftKey) {
      if (active === first || !container.contains(active)) {
        event.preventDefault()
        last.focus()
      }
    } else if (active === last || !container.contains(active)) {
      event.preventDefault()
      first.focus()
    }
  }

  document.addEventListener('keydown', handleKeyDown)

  let released = false
  return () => {
    if (released) return
    released = true
    const idx = focusTrapStack.lastIndexOf(trapId)
    if (idx >= 0) {
      focusTrapStack.splice(idx, 1)
    }
    document.removeEventListener('keydown', handleKeyDown)
    restoreFocus(previouslyFocused)
  }
}

let globalListenersAttached = false

function onDocumentKeyDown(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  if (defaultLayerStack.dismissTop('escape')) {
    event.stopPropagation()
  }
}

function onDocumentPointerDown(event: PointerEvent) {
  defaultLayerStack.handlePointerDown(event.target)
}

function syncGlobalListeners() {
  if (typeof document === 'undefined') return
  const hasLayers = defaultLayerStack.size() > 0
  if (hasLayers && !globalListenersAttached) {
    document.addEventListener('keydown', onDocumentKeyDown)
    document.addEventListener('pointerdown', onDocumentPointerDown, true)
    globalListenersAttached = true
  } else if (!hasLayers && globalListenersAttached) {
    document.removeEventListener('keydown', onDocumentKeyDown)
    document.removeEventListener('pointerdown', onDocumentPointerDown, true)
    globalListenersAttached = false
  }
}

export function bindDismissableLayer(layer: DismissableLayer): () => void {
  const remove = defaultLayerStack.push(layer)
  syncGlobalListeners()
  return () => {
    remove()
    syncGlobalListeners()
  }
}
