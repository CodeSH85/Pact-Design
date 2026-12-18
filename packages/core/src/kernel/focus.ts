const TABBABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'audio[controls]',
  'video[controls]',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]'
].join(',')

function isElementVisible(element: HTMLElement): boolean {
  if (typeof window === 'undefined') return true
  const style = window.getComputedStyle(element)
  if (style.display === 'none' || style.visibility === 'hidden') return false
  if (style.display !== 'contents' && element.getClientRects().length === 0) return false
  return true
}

export function isFocusable(element: Element): element is HTMLElement {
  if (!(element instanceof HTMLElement)) return false
  if (element.hasAttribute('disabled') || element.getAttribute('aria-disabled') === 'true') {
    return false
  }
  if (element.closest('[inert], [hidden]')) return false
  if (!isElementVisible(element)) return false
  if (element.tabIndex < 0 && !element.hasAttribute('tabindex')) return false
  return true
}

export function getTabbableElements(container: ParentNode): HTMLElement[] {
  const candidates = Array.from(container.querySelectorAll(TABBABLE_SELECTOR))
  const tabbable: HTMLElement[] = []

  for (const node of candidates) {
    if (!(node instanceof HTMLElement)) continue
    if (node.tabIndex < 0) continue
    if (node.closest('[inert], [hidden]')) continue
    if (node.hasAttribute('disabled')) continue
    if (!isElementVisible(node)) continue
    tabbable.push(node)
  }

  return tabbable
}

export function focusFirst(container: ParentNode): boolean {
  const first = getTabbableElements(container)[0]
  if (!first) return false
  first.focus()
  return true
}

export function restoreFocus(target: Element | null | undefined): void {
  if (target instanceof HTMLElement && target.isConnected) {
    target.focus()
  }
}
