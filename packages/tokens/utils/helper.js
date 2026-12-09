export function isNullish(value) {
  return value === undefined || value === null
}

export const clamp01 = (n) => Math.min(1, Math.max(0, n))

export const round = (n, decimals = 4) =>
  Math.round((n + Number.EPSILON) * 10 ** decimals) / 10 ** decimals

export const toKebabCase = (str) =>
  String(str)
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[\s_]+/g, '-')
    .toLowerCase()

export const deepCloneJson = (value) =>
  value === undefined ? value : JSON.parse(JSON.stringify(value))

export const isJsonEqual = (a, b) => JSON.stringify(a) === JSON.stringify(b)
