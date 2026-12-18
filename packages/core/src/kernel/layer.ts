export interface DismissableLayer {
  id: string
  onDismiss: (reason: 'escape' | 'pointer-outside') => void
  contains?: (target: EventTarget | null) => boolean
  dismissOnPointerOutside?: boolean
}

export interface LayerStack {
  push: (layer: DismissableLayer) => () => void
  top: () => DismissableLayer | undefined
  size: () => number
  contains: (target: EventTarget | null) => boolean
  dismissTop: (reason: 'escape' | 'pointer-outside') => boolean
  handlePointerDown: (target: EventTarget | null) => boolean
}

export function createLayerStack(): LayerStack {
  const stack: DismissableLayer[] = []

  const remove = (id: string) => {
    const idx = stack.findIndex((item) => item.id === id)
    if (idx >= 0) {
      stack.splice(idx, 1)
    }
  }

  return {
    push(layer) {
      remove(layer.id)
      stack.push(layer)
      return () => remove(layer.id)
    },
    top: () => stack[stack.length - 1],
    size: () => stack.length,
    contains: (target) => stack.some((layer) => Boolean(layer.contains?.(target))),
    dismissTop(reason) {
      const current = stack[stack.length - 1]
      if (!current) return false
      current.onDismiss(reason)
      return true
    },
    handlePointerDown(target) {
      for (let i = stack.length - 1; i >= 0; i -= 1) {
        const current = stack[i]
        if (current.dismissOnPointerOutside === false) continue
        if (current.contains?.(target)) return false
        current.onDismiss('pointer-outside')
        return true
      }
      return false
    }
  }
}

export const defaultLayerStack = createLayerStack()
