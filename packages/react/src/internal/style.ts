import { type CSSProperties } from 'react'
import { dataAttrs } from '@pact-design/core/kernel'

export const VISUALLY_HIDDEN_STYLE: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  whiteSpace: 'nowrap',
  border: 0
}

// Covers the full position:relative control wrapper so touch-to-explore screen
// readers and browser pointer hit-testing target the native <input> directly.
export const HIDDEN_CONTROL_INPUT_STYLE: CSSProperties = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  margin: 0,
  padding: 0,
  opacity: 0,
  cursor: 'inherit'
}

export { dataAttrs }
