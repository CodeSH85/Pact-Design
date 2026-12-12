import { dataAttrs } from '../../kernel/dom.ts'

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'full'

export function getModalOverlayProps() {
  return dataAttrs({ entering: true })
}

export function getModalPanelProps(options: { size?: ModalSize } = {}) {
  return dataAttrs({
    size: options.size ?? 'md',
    entering: true
  })
}
