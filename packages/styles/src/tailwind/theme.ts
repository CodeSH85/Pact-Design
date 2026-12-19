import type { FontSizeValue, UnoTheme } from '../uno/preset.ts'

const FILE_HEADER = '/* Do not edit directly, this file was auto-generated. */'

const INLINE_SLOT_PREFIXES: Array<{
  slot: Exclude<keyof UnoTheme, 'breakpoints' | 'containers' | 'fontSize'>
  prefix: string
  skipKeys?: ReadonlySet<string>
}> = [
  { slot: 'colors', prefix: '--color-' },
  { slot: 'borderColor', prefix: '--color-border-' },
  { slot: 'spacing', prefix: '--spacing-' },
  { slot: 'borderRadius', prefix: '--radius-' },
  { slot: 'boxShadow', prefix: '--shadow-' },
  { slot: 'fontFamily', prefix: '--font-' },
  { slot: 'fontWeight', prefix: '--font-weight-' },
  { slot: 'lineHeight', prefix: '--leading-' },
  { slot: 'letterSpacing', prefix: '--tracking-' },
  { slot: 'easing', prefix: '--ease-', skipKeys: new Set(['DEFAULT']) }
]

const FONT_SIZE_MODIFIER_KEYS = ['line-height', 'letter-spacing', 'font-weight'] as const

function pushDeclaration(
  lines: string[],
  seen: Set<string>,
  property: string,
  value: string
): void {
  if (seen.has(property)) {
    throw new Error(`Duplicate Tailwind @theme custom property: ${property}`)
  }
  seen.add(property)
  lines.push(`  ${property}: ${value};`)
}

function appendFontSizeDeclarations(
  lines: string[],
  seen: Set<string>,
  fontSize: Record<string, FontSizeValue>
): void {
  for (const [key, entry] of Object.entries(fontSize)) {
    if (typeof entry === 'string') {
      pushDeclaration(lines, seen, `--text-${key}`, entry)
      continue
    }
    const [size, modifiers] = entry
    pushDeclaration(lines, seen, `--text-${key}`, size)
    for (const mod of FONT_SIZE_MODIFIER_KEYS) {
      const modVal = modifiers[mod]
      if (modVal) {
        pushDeclaration(lines, seen, `--text-${key}--${mod}`, modVal)
      }
    }
  }
}

export function formatTailwindThemeCss(theme: UnoTheme): string {
  const seen = new Set<string>()
  const staticLines: string[] = []
  const inlineLines: string[] = []

  // Breakpoint and container query values must stay static in @theme rather than @theme inline.
  for (const [key, value] of Object.entries(theme.breakpoints)) {
    pushDeclaration(staticLines, seen, `--breakpoint-${key}`, value)
  }
  for (const [key, value] of Object.entries(theme.containers)) {
    pushDeclaration(staticLines, seen, `--container-${key}`, value)
  }

  for (const { slot, prefix, skipKeys } of INLINE_SLOT_PREFIXES) {
    for (const [key, value] of Object.entries(theme[slot])) {
      if (skipKeys?.has(key)) continue
      pushDeclaration(inlineLines, seen, `${prefix}${key}`, value)
    }
  }
  appendFontSizeDeclarations(inlineLines, seen, theme.fontSize)

  return [
    FILE_HEADER,
    `@theme {\n${staticLines.join('\n')}\n}`,
    `@theme inline {\n${inlineLines.join('\n')}\n}`
  ].join('\n\n')
}
