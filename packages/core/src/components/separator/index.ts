import { dataAttrs } from '../../kernel/dom.ts'

export type SeparatorOrientation = 'horizontal' | 'vertical'
export type SeparatorEmphasis = 'subtle' | 'default' | 'strong'

export interface SeparatorCoreOptions {
  orientation?: SeparatorOrientation
  emphasis?: SeparatorEmphasis
  decorative?: boolean
  elementType?: 'hr' | 'div' | 'span'
}

export interface SeparatorElementProps {
  role?: 'separator' | 'none'
  'aria-orientation'?: SeparatorOrientation
  'aria-hidden'?: 'true'
  'data-orientation': SeparatorOrientation
  'data-emphasis': SeparatorEmphasis
}

export function getSeparatorProps(options: SeparatorCoreOptions = {}): SeparatorElementProps {
  const orientation: SeparatorOrientation = options.orientation ?? 'horizontal'
  const emphasis: SeparatorEmphasis = options.emphasis ?? 'subtle'
  const elementType = options.elementType ?? (orientation === 'horizontal' ? 'hr' : 'div')
  const attrs = dataAttrs({ orientation, emphasis })

  if (options.decorative) {
    return {
      role: 'none',
      'aria-hidden': 'true',
      'data-orientation': attrs['data-orientation'] as SeparatorOrientation,
      'data-emphasis': attrs['data-emphasis'] as SeparatorEmphasis
    }
  }

  return {
    ...(elementType !== 'hr' ? { role: 'separator' as const } : {}),
    ...(orientation === 'vertical' ? { 'aria-orientation': 'vertical' as const } : {}),
    'data-orientation': attrs['data-orientation'] as SeparatorOrientation,
    'data-emphasis': attrs['data-emphasis'] as SeparatorEmphasis
  }
}
