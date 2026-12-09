export { getTokenColorString } from './color.js'

export interface ApcaLevelInfo {
  tier: string
  usage: string
  css: string
}

export interface ContrastEvaluation {
  lc: number
  absLc: number
  targetMinLc: number
  ratio: number
  targetMinRatio: number
  passesTarget: boolean
  passesWcag: boolean
  passesAANormal: boolean
  passesAALarge: boolean
  passesAAANormal: boolean
  colorStr: unknown
  backgroundVal: unknown
}

export function calculateContrast(colorVal: unknown, backgroundVal?: unknown): number
export function getWcagLevel(ratio: number): string
export function calculateAPCA(textVal: unknown, backgroundVal?: unknown): number
export function getApcaLevel(lc: number): ApcaLevelInfo
export function pickReadableTextColor(value: unknown): '#fff' | '#000'
export function evaluateContrast(
  colorVal: unknown,
  backgroundVal?: unknown,
  targetMinRatio?: number,
  targetMinLc?: number
): ContrastEvaluation
