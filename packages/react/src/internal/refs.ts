import type { ReactElement, Ref } from 'react'

export function assignRef<T>(ref: Ref<T> | undefined, value: T | null): void {
  if (!ref) return
  if (typeof ref === 'function') {
    ref(value)
  } else {
    (ref as { current: T | null }).current = value
  }
}

export function getElementRef<T>(element: ReactElement): Ref<T> | undefined {
  const propsRef = (element.props as { ref?: Ref<T> } | null)?.ref
  if (propsRef != null) return propsRef
  // React 18 stores ref as an own data property; React 19 dev defines a warning getter
  const descriptor = Object.getOwnPropertyDescriptor(element, 'ref')
  if (descriptor && 'value' in descriptor) {
    return (descriptor.value as Ref<T> | null | undefined) ?? undefined
  }
  return undefined
}
