import { clsx, type ClassValue } from 'clsx'
import { composeRenderProps } from 'react-aria-components'
import { dataAttrs } from '@pact-design/core/kernel'

export type RenderClassName<T> = string | ((values: T) => string) | undefined

export function pdClass<T>(
  className: RenderClassName<T>,
  ...base: ClassValue[]
): string | ((values: T) => string) {
  return composeRenderProps(className, (cn) => clsx(...base, cn))
}

export { dataAttrs }
