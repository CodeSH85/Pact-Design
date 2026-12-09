import { contrast as _contrast, contrastAPCA } from 'chroma-js'
import { getTokenColorString, parseChromaColor } from './color.js'
import { round } from './helper.js'

export { getTokenColorString }

/**
 * Calculates WCAG 2.x contrast ratio between two color values (any supported format).
 */
export function calculateContrast(colorVal, backgroundVal = '#ffffff') {
  try {
    const ca = parseChromaColor(colorVal)
    const cb = parseChromaColor(backgroundVal)
    if (!ca || !cb) return 0
    return round(_contrast(ca, cb), 2)
  } catch {
    return 0
  }
}

/**
 * Checks WCAG 2.x contrast level by ratio value.
 */
export function getWcagLevel(ratio) {
  if (ratio >= 7) return 'AAA'
  if (ratio >= 4.5) return 'AA'
  if (ratio >= 3) return 'AA Large'
  return 'Fail'
}

/**
 * Calculates APCA-W3 (0.1.9 / SAPC 4g) perceptual lightness contrast (Lc)
 * between foreground `textVal` and `backgroundVal`.
 * Polarity-sensitive: positive Lc = dark text on light bg; negative Lc = light text on dark bg.
 */
export function calculateAPCA(textVal, backgroundVal = '#ffffff') {
  try {
    const ct = parseChromaColor(textVal)
    const cb = parseChromaColor(backgroundVal)
    if (!ct || !cb) return 0
    return round(contrastAPCA(ct, cb), 1)
  } catch {
    return 0
  }
}

/**
 * APCA Bronze/Silver level classification based on |Lc|.
 */
export function getApcaLevel(lc) {
  const abs = Math.abs(lc)
  if (abs >= 90) return { tier: 'Lc 90+', usage: 'Preferred Body', css: 'Lc-90' }
  if (abs >= 75) return { tier: 'Lc 75+', usage: 'Body Text', css: 'Lc-75' }
  if (abs >= 60) return { tier: 'Lc 60+', usage: 'Content / UI', css: 'Lc-60' }
  if (abs >= 45) return { tier: 'Lc 45+', usage: 'Large / Icon', css: 'Lc-45' }
  if (abs >= 30) return { tier: 'Lc 30+', usage: 'Spot / Border', css: 'Lc-30' }
  return { tier: 'Fail', usage: 'Low (<30)', css: 'Fail' }
}

/** Picks white or black text for the best APCA perceptual contrast on a given background color value. */
export const pickReadableTextColor = (value) =>
  Math.abs(calculateAPCA('#ffffff', value)) >= Math.abs(calculateAPCA('#000000', value))
    ? '#fff'
    : '#000'

/**
 * Evaluates both APCA-W3 (perceptual) and WCAG 2.x (luminance ratio) contrast
 * for a foreground color against a background color.
 */
export function evaluateContrast(
  colorVal,
  backgroundVal = '#ffffff',
  targetMinRatio = 4.5,
  targetMinLc = 60
) {
  const ratio = calculateContrast(colorVal, backgroundVal)
  const lc = calculateAPCA(colorVal, backgroundVal)
  const absLc = Math.abs(lc)
  const colorStr = getTokenColorString(colorVal) || colorVal

  const passesTarget = absLc >= targetMinLc
  const passesWcag = ratio >= targetMinRatio

  return {
    lc,
    absLc,
    targetMinLc,
    ratio,
    targetMinRatio,
    passesTarget,
    passesWcag,
    passesAANormal: ratio >= 4.5,
    passesAALarge: ratio >= 3.0,
    passesAAANormal: ratio >= 7.0,
    colorStr,
    backgroundVal
  }
}
