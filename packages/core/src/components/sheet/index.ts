import { dataAttrs } from '../../kernel/dom.ts'

export type SheetPosition = 'right' | 'left' | 'end' | 'start' | 'bottom' | 'top' | 'center'
export type SheetSize = 'sm' | 'md' | 'lg' | 'xl' | 'full'

export interface SheetLayoutStyle {
  position: 'fixed'
  inset: 0
  display: 'flex'
  alignItems: 'stretch' | 'flex-start' | 'flex-end' | 'center'
  justifyContent: 'flex-start' | 'flex-end' | 'center' | 'stretch'
}

export function getSheetOverlayLayoutStyle(position: SheetPosition = 'right'): SheetLayoutStyle {
  switch (position) {
    case 'left':
    case 'start':
      return {
        position: 'fixed',
        inset: 0,
        display: 'flex',
        alignItems: 'stretch',
        justifyContent: 'flex-start'
      }
    case 'top':
      return {
        position: 'fixed',
        inset: 0,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'stretch'
      }
    case 'bottom':
      return {
        position: 'fixed',
        inset: 0,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'stretch'
      }
    case 'center':
      return {
        position: 'fixed',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }
    case 'right':
    case 'end':
    default:
      return {
        position: 'fixed',
        inset: 0,
        display: 'flex',
        alignItems: 'stretch',
        justifyContent: 'flex-end'
      }
  }
}

export function getSheetBackdropStyle() {
  return {
    position: 'fixed' as const,
    inset: 0
  }
}

export function getSheetPanelProps(options: {
  position?: SheetPosition
  size?: SheetSize
} = {}) {
  return dataAttrs({
    position: options.position ?? 'right',
    size: options.size ?? 'md',
    entering: true
  })
}
