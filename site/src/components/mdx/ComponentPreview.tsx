import type { ReactNode } from 'react'
import { usePreviewDensity } from '../../utils/preview-density'
import { usePreviewDirection } from '../../utils/preview-direction'

export interface ComponentPreviewProps {
  align?: 'center' | 'start' | 'stretch'
  className?: string
  children?: ReactNode
}

export function ComponentPreview({
  align = 'center',
  className = '',
  children
}: ComponentPreviewProps) {
  const density = usePreviewDensity()
  const direction = usePreviewDirection()
  const layoutClass =
    align === 'stretch'
      ? 'flex-col items-stretch'
      : align === 'start'
        ? 'flex-wrap items-center justify-start'
        : 'flex-wrap items-center justify-center'

  return (
    <div
      data-component-preview=""
      data-density={density}
      dir={direction}
      className={`flex gap-sm sm:gap-md p-sm sm:p-md md:p-lg max-w-full overflow-x-auto rounded-sm bg-layer-2 border border-default ${layoutClass} ${className}`.trim()}
    >
      {children}
    </div>
  )
}
