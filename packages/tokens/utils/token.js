/**
 * DTCG token utilities: flatten, resolve aliases, format token values,
 * and generate preview CSS custom properties.
 */
import { colorValueToCss, colorValueToHex } from './color.js'
import { round, toKebabCase } from './helper.js'

export const REF_RE = /^\{([^{}]+)\}$/

export const TYPOGRAPHY_PROPS = {
  fontFamily: { type: 'fontFamily', css: 'font-family', hint: 'family' },
  fontSize: { type: 'dimension', css: 'font-size', hint: 'font.size' },
  fontWeight: { type: 'fontWeight', css: 'font-weight', hint: 'weight' },
  lineHeight: { type: 'number', css: 'line-height', hint: 'line-height' },
  letterSpacing: { type: 'dimension', css: 'letter-spacing', hint: 'letter-spacing' }
}

export const SHADOW_PROPS = {
  offsetX: { type: 'dimension', css: 'offset-x', hint: 'offset' },
  offsetY: { type: 'dimension', css: 'offset-y', hint: 'offset' },
  blur: { type: 'dimension', css: 'blur', hint: 'blur' },
  spread: { type: 'dimension', css: 'spread', hint: 'spread' },
  color: { type: 'color', css: 'color', hint: 'shadow.color' }
}

/**
 * `$extensions` key for web-only output hints. DTCG dimensions only allow px and rem, so
 * `{ "letterSpacingUnit": "em" }` on a typography token (or any group above it) asks CSS
 * generators to emit letter-spacing relative to that token's own font size. The `$value`
 * stays DTCG-valid rem for design tools; both forms render identically at that size.
 */
export const WEB_EXTENSION = 'org.pact.web'

/** Merges `org.pact.web` hints inherited from groups with the node's own (node wins). */
export const mergeWebExtension = (inherited, node) => {
  const own = node?.$extensions?.[WEB_EXTENSION]
  return own && typeof own === 'object' ? { ...inherited, ...own } : inherited
}

/** Converts a resolved letter-spacing into em of the given resolved font size, e.g. "-0.008em". */
export function letterSpacingToEm(letterSpacing, fontSize) {
  const ls = dimensionToPx(letterSpacing)
  const fs = dimensionToPx(fontSize)
  if (ls === null || fs === null || fs === 0) {
    throw new TokenError('letterSpacingUnit "em" needs px/rem letterSpacing and a non-zero px/rem fontSize')
  }
  const em = Math.round((ls / fs) * 10000) / 10000
  return `${em === 0 ? 0 : em}em`
}

export const isTokenNode = (node) =>
  !!node && typeof node !== 'function' && typeof node === 'object' && !Array.isArray(node) && '$value' in node

export const parseTokenRef = (value) =>
  typeof value === 'string' ? value.match(REF_RE)?.[1] ?? null : null

export class TokenError extends Error {}

/**
 * JS objects hoist integer-like keys ("10") ahead of others ("01"), which would
 * scramble scales such as 01…10. When every sibling key is numeric we sort numerically;
 * otherwise insertion order is kept.
 */
export function orderedEntries(obj) {
  const entries = Object.entries(obj)
  const keys = entries.map(([k]) => k).filter((k) => !k.startsWith('$'))
  if (keys.length > 1 && keys.every((k) => /^\d+$/.test(k))) {
    return entries.sort(([a], [b]) => {
      const ma = a.startsWith('$')
      const mb = b.startsWith('$')
      if (ma || mb) return ma === mb ? 0 : ma ? -1 : 1
      return Number(a) - Number(b)
    })
  }
  return entries
}

/** JSON.stringify that applies `orderedEntries` to every object (2-space indent). */
export function stringifyTokens(value, indent = '') {
  const next = `${indent}  `
  if (Array.isArray(value)) {
    if (!value.length) return '[]'
    if (value.every((v) => typeof v === 'string')) return `[${value.map((v) => JSON.stringify(v)).join(', ')}]`
    return `[\n${value.map((v) => next + stringifyTokens(v, next)).join(',\n')}\n${indent}]`
  }
  if (value && typeof value === 'object') {
    const entries = orderedEntries(value).filter(([, v]) => v !== undefined)
    if (!entries.length) return '{}'
    return `{\n${entries.map(([k, v]) => `${next}${JSON.stringify(k)}: ${stringifyTokens(v, next)}`).join(',\n')}\n${indent}}`
  }
  return JSON.stringify(value)
}

export const getThemeFromPath = (file) =>
  file.endsWith('.dark.json') ? 'dark' : file.endsWith('.light.json') ? 'light' : null

export const getTierFromPath = (file) => file.split('/').at(-2)

/** Density modes; `comfortable` is the default and is emitted on `:root`. */
export const DENSITY_MODES = ['comfortable', 'compact']

export const getDensityFromPath = (file) =>
  file.endsWith('.compact.json') ? 'compact' : file.endsWith('.comfortable.json') ? 'comfortable' : null

export const getFileStem = (file) =>
  file.split('/').at(-1).replace(/\.(light|dark|comfortable|compact)\.json$/, '').replace(/\.json$/, '')

export const getCategoryFromPath = (file) =>
  getTierFromPath(file) === 'component' ? 'component' : getFileStem(file)

/** Keeps mode-less files plus the files of the given theme and density (null skips that axis). */
export const filterFilesForTheme = (files, theme = 'light', density = 'comfortable') =>
  Object.fromEntries(
    Object.entries(files).filter(([file]) => {
      const t = getThemeFromPath(file)
      const d = getDensityFromPath(file)
      return (!theme || t === null || t === theme) && (!density || d === null || d === density)
    })
  )

/**
 * Flattens a map of token JSON files into a single `Map<id, Token>` for the given theme and
 * density modes. Pass null for either to keep every file of that axis.
 */
export function flattenTokenFiles(files, theme = 'light', density = 'comfortable') {
  const tokens = new Map()
  const issues = []
  const sourceFiles = filterFilesForTheme(files, theme, density)

  const walk = (node, path, inheritedType, file, inheritedWeb) => {
    if (!node || typeof node !== 'object' || Array.isArray(node)) return
    const type = node.$type ?? inheritedType
    const web = mergeWebExtension(inheritedWeb, node)
    if (isTokenNode(node)) {
      const id = path.join('.')
      if (tokens.has(id)) {
        issues.push({
          id,
          file,
          message: `Duplicate token definition; overrides existing token from ${tokens.get(id).file}`
        })
      }
      tokens.set(id, web ? { id, path, file, node, type, web } : { id, path, file, node, type })
      return
    }
    for (const [key, child] of orderedEntries(node)) {
      if (key === '$root' || !key.startsWith('$')) walk(child, [...path, key], type, file, web)
    }
  }

  for (const [file, json] of Object.entries(sourceFiles)) walk(json, [], undefined, file, undefined)

  // Alias tokens without an explicit $type inherit the type of their target
  for (const token of tokens.values()) {
    if (token.type) continue
    let ref = parseTokenRef(token.node.$value)
    const seen = new Set()
    while (ref && !seen.has(ref)) {
      seen.add(ref)
      const target = tokens.get(ref)
      if (!target) break
      if (target.type) { token.type = target.type; break }
      ref = parseTokenRef(target.node.$value)
    }
    if (!token.type) {
      issues.push({ id: token.id, file: token.file, message: 'Missing $type and unable to infer from reference' })
    }
  }

  return { tokens, issues }
}

/** Recursively resolves `{alias}` references anywhere inside a value. */
export function resolveTokenValue(value, tokens, stack = []) {
  const ref = parseTokenRef(value)
  if (ref) {
    if (stack.includes(ref)) throw new TokenError(`Circular reference detected: ${[...stack, ref].join(' -> ')}`)
    const target = tokens.get(ref)
    if (!target) throw new TokenError(`Unresolved token reference {${ref}}`)
    return resolveTokenValue(target.node.$value, tokens, [...stack, ref])
  }
  if (Array.isArray(value)) return value.map((v) => resolveTokenValue(v, tokens, stack))
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, resolveTokenValue(v, tokens, stack)]))
  }
  return value
}

export function tryResolveToken(token, tokens) {
  try {
    return { value: resolveTokenValue(token.node.$value, tokens, [token.id]) }
  } catch(err) {
    return { error: err.message }
  }
}

/** Collects every alias used by a token (including inside composite values). */
export function collectTokenRefs(value, out = []) {
  const ref = parseTokenRef(value)
  if (ref) out.push(ref)
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => collectTokenRefs(v, out))
  return out
}

/** Checks whether `candidateId` transitively references `targetId` in `tokens`. */
export function dependsOnToken(candidateId, targetId, tokens, seen = new Set()) {
  if (candidateId === targetId) return true
  if (seen.has(candidateId)) return false
  seen.add(candidateId)
  const t = tokens.get(candidateId)
  return !!t && collectTokenRefs(t.node.$value).some((ref) => dependsOnToken(ref, targetId, tokens, seen))
}

/** Map of token id -> ids of tokens that reference it. */
export function buildTokenUsageMap(tokens) {
  const usage = new Map()
  for (const token of tokens.values()) {
    for (const ref of collectTokenRefs(token.node.$value)) {
      if (!usage.has(ref)) usage.set(ref, [])
      usage.get(ref).push(token.id)
    }
  }
  return usage
}

export const CSS_VAR_PREFIX = 'pd'

export const toCssVarName = (path) => {
  const segments = (Array.isArray(path) ? path : path.split('.')).filter((seg) => seg !== '$root')
  const full = segments[0] === CSS_VAR_PREFIX ? segments : [CSS_VAR_PREFIX, ...segments]
  return `--${full.map(toKebabCase).join('-')}`
}

export function dimensionToPx(dim) {
  if (!dim || typeof dim !== 'object') return null
  const n = Number(dim.value)
  if (dim.unit === 'px') return n
  if (dim.unit === 'rem' || dim.unit === 'em') return n * 16
  return null
}

export function parseDimension(value) {
  if (value && typeof value === 'object') return { value: Number(value.value), unit: value.unit ?? 'px' }
  const m = String(value).match(/^(-?[\d.]+)\s*([a-z%]*)$/i)
  return m ? { value: Number(m[1]), unit: m[2] || 'px' } : { value: 0, unit: 'px' }
}

export function dimensionToCss(v) {
  if (v && typeof v === 'object' && 'value' in v) return `${v.value}${v.unit ?? ''}`
  return String(v ?? '')
}

export function fontFamilyToCss(v) {
  const list = Array.isArray(v) ? v : String(v).split(',')
  return list
    .map((f) => String(f).trim())
    .map((f) => (/\s/.test(f) && !/^['"]/.test(f) ? `"${f}"` : f))
    .join(', ')
}

/** Converts a *resolved* value of a given DTCG type into a CSS value. */
export function valueToCss(type, v) {
  switch (type) {
    case 'color': return colorValueToCss(v)
    case 'dimension':
    case 'duration': return dimensionToCss(v)
    case 'fontFamily': return fontFamilyToCss(v)
    case 'fontWeight':
    case 'number':
    case 'strokeStyle': return typeof v === 'object' ? null : String(v)
    case 'cubicBezier': return Array.isArray(v) ? `cubic-bezier(${v.join(', ')})` : null
    default: return typeof v === 'object' ? null : String(v)
  }
}

/** Formats a resolved token value for human-readable UI display. */
export function formatTokenValue(type, v, web) {
  if (v === undefined) return ''
  switch (type) {
    case 'color': {
      const alpha = v && typeof v === 'object' && v.alpha !== undefined && v.alpha < 1 ? ` · α ${v.alpha}` : ''
      return colorValueToHex(v) + alpha
    }
    case 'dimension': {
      const px = dimensionToPx(v)
      const css = dimensionToCss(v)
      return px !== null && v.unit !== 'px' ? `${css} · ${round(px, 2)}px` : css
    }
    case 'duration': return dimensionToCss(v)
    case 'cubicBezier': return Array.isArray(v) ? `cubic-bezier(${v.join(', ')})` : String(v)
    case 'fontFamily': return fontFamilyToCss(v)
    case 'typography': {
      const size = dimensionToPx(v.fontSize)
      const ls = web?.letterSpacingUnit === 'em' && v.letterSpacing && v.fontSize
        ? letterSpacingToEm(v.letterSpacing, v.fontSize)
        : dimensionToCss(v.letterSpacing)
      const parts = [
        size !== null ? `${round(size, 2)}px` : dimensionToCss(v.fontSize),
        `/ ${v.lineHeight}`,
        `· ${v.fontWeight}`,
        `· ls ${ls}`
      ]
      return parts.join(' ')
    }
    case 'shadow': {
      const pxOrCss = (d) => {
        const px = dimensionToPx(d)
        return px !== null ? `${round(px, 2)}px` : dimensionToCss(d)
      }
      const c = v.color && typeof v.color === 'object' && v.color.alpha !== undefined && v.color.alpha < 1
        ? `${colorValueToHex(v.color)} · α ${v.color.alpha}`
        : colorValueToHex(v.color)
      return `${pxOrCss(v.offsetX)} ${pxOrCss(v.offsetY)} ${pxOrCss(v.blur)} ${pxOrCss(v.spread)} · ${c}`
    }
    default: return typeof v === 'object' ? JSON.stringify(v) : String(v)
  }
}

/** CSS for a possibly-aliased value: aliases become var() so the cascade stays live. */
function partToCss(type, raw, tokens, selfId) {
  const ref = parseTokenRef(raw)
  if (ref) {
    if (!tokens.has(ref)) throw new TokenError(`Unresolved token reference {${ref}}`)
    return `var(${toCssVarName(ref)})`
  }
  return valueToCss(type, resolveTokenValue(raw, tokens, [selfId]))
}

function buildCssBlock(tokens, filterPred = () => true) {
  const lines = []
  const errors = []

  for (const token of tokens.values()) {
    if (!filterPred(token)) continue
    const name = toCssVarName(token.path)
    const raw = token.node.$value
    try {
      resolveTokenValue(raw, tokens, [token.id])

      if (token.type === 'typography') {
        const ref = parseTokenRef(raw)
        for (const [prop, meta] of Object.entries(TYPOGRAPHY_PROPS)) {
          const sub = ref
            ? `var(${toCssVarName(ref)}-${toKebabCase(prop)})`
            : raw?.[prop] === undefined
              ? null
              : prop === 'letterSpacing' && token.web?.letterSpacingUnit === 'em'
                ? letterSpacingToEm(
                  resolveTokenValue(raw.letterSpacing, tokens, [token.id]),
                  resolveTokenValue(raw.fontSize, tokens, [token.id])
                )
                : partToCss(meta.type, raw[prop], tokens, token.id)
          if (sub) lines.push(`  ${name}-${toKebabCase(prop)}: ${sub};`)
        }
        lines.push(
          `  ${name}: var(${name}-font-weight) var(${name}-font-size)/var(${name}-line-height) var(${name}-font-family);`
        )
        continue
      }

      if (token.type === 'shadow') {
        const ref = parseTokenRef(raw)
        for (const [prop, meta] of Object.entries(SHADOW_PROPS)) {
          const sub = ref
            ? `var(${toCssVarName(ref)}-${toKebabCase(prop)})`
            : raw?.[prop] !== undefined ? partToCss(meta.type, raw[prop], tokens, token.id) : null
          if (sub) lines.push(`  ${name}-${toKebabCase(prop)}: ${sub};`)
        }
        lines.push(
          `  ${name}: var(${name}-offset-x) var(${name}-offset-y) var(${name}-blur) var(${name}-spread) var(${name}-color);`
        )
        continue
      }

      const css = partToCss(token.type, raw, tokens, token.id)
      if (css === null) throw new TokenError(`Unsupported token value for type "${token.type}"`)
      lines.push(`  ${name}: ${css};`)
    } catch(err) {
      errors.push({ id: token.id, file: token.file, message: err.message })
      lines.push(`  /* ${name}: ${err.message} */`)
    }
  }

  return { lines, errors }
}

/**
 * Generates live preview CSS custom properties for the Token Playground.
 */
export function buildPreviewCss(tokens, darkTokens = null) {
  const base = buildCssBlock(tokens)
  const errors = [...base.errors]
  let css = `:root, [data-theme="light"], [data-canvas="light"] {\n${base.lines.join('\n')}\n}\n`

  if (darkTokens) {
    const dark = buildCssBlock(darkTokens, (t) => getThemeFromPath(t.file) === 'dark')
    errors.push(...dark.errors)
    if (dark.lines.length) {
      css += `\n[data-theme="dark"], [data-canvas="dark"] {\n${dark.lines.join('\n')}\n}\n`
    }
  }

  return { css, errors }
}
