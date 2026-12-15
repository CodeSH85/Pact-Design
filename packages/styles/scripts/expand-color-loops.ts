/**
 * Expands `@pd-each-color` blocks in component source CSS before Lightning CSS sees it.
 *
 *   @pd-each-color primary, secondary, danger {
 *     &:where([data-color="__color__"]) {
 *       background-color: var(--pd-system-color-bg-__color__-solid);
 *     }
 *   }
 *
 * The body is repeated once per listed color, in order, with every `__color__`
 * replaced by the color name. Everything inside the at-rule stays valid CSS, and the
 * compiled output is plain, flat rules: no private custom properties are introduced.
 */

const AT_RULE = '@pd-each-color'
const PLACEHOLDER = /__color__/g
const COLOR_NAME = /^[a-z][a-z0-9-]*$/

function findClosingBrace(source: string, openIndex: number): number {
  let depth = 0
  for (let i = openIndex; i < source.length; i++) {
    if (source.startsWith('/*', i)) {
      const end = source.indexOf('*/', i + 2)
      if (end === -1) break
      i = end + 1
      continue
    }
    const ch = source[i]
    if (ch === '{') depth++
    else if (ch === '}' && --depth === 0) return i
  }
  throw new Error(`Unbalanced braces in ${AT_RULE} block`)
}

export function expandColorLoops(source: string, filename = '<css>'): string {
  let result = ''
  let cursor = 0

  for (;;) {
    const start = source.indexOf(AT_RULE, cursor)
    if (start === -1) break

    const open = source.indexOf('{', start)
    if (open === -1) throw new Error(`${filename}: ${AT_RULE} without a body`)
    const close = findClosingBrace(source, open)

    const colors = source
      .slice(start + AT_RULE.length, open)
      .split(',')
      .map((name) => name.trim())
    const invalid = colors.filter((name) => !COLOR_NAME.test(name))
    if (colors.length === 0 || invalid.length > 0) {
      throw new Error(`${filename}: invalid color list in ${AT_RULE}: ${invalid.join(', ') || '(empty)'}`)
    }

    const body = source.slice(open + 1, close)
    if (!body.includes('__color__')) {
      throw new Error(`${filename}: ${AT_RULE} body never uses __color__`)
    }
    if (body.includes(AT_RULE)) {
      throw new Error(`${filename}: nested ${AT_RULE} is not supported`)
    }

    result += source.slice(cursor, start)
    result += colors.map((name) => body.replace(PLACEHOLDER, name)).join('\n')
    cursor = close + 1
  }

  return result + source.slice(cursor)
}
