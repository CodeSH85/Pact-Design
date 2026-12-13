import { dataAttrs } from '../../kernel/dom.ts'
import { type FloatingPlacement, type FloatingSide } from '../../kernel/popper.ts'

export type PopoverPlacement = FloatingPlacement

export function getPopoverContentProps(options: {
  side: FloatingSide
  entering?: boolean
}) {
  return dataAttrs({
    placement: options.side,
    entering: options.entering ?? true ? true : undefined
  })
}
