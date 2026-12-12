export interface DismissableLayer {
  id: string
  onDismiss: (reason: 'escape' | 'pointer-outside') => void
  contains?: (target: EventTarget | null) => boolean
}

export interface LayerStack {
  push: (layer: DismissableLayer) => () => void
  top: () => DismissableLayer | undefined
  size: () => number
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
    dismissTop(reason) {
      const current = stack[stack.length - 1]
      if (!current) return false
      current.onDismiss(reason)
      return true
    },
    handlePointerDown(target) {
      const current = stack[stack.length - 1]
      if (!current) return false
      if (current.contains?.(target)) return false
      current.onDismiss('pointer-outside')
      return true
    }
  }
}

export const defaultLayerStack = createLayerStack()
