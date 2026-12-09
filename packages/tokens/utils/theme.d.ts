export type ThemeMode = 'light' | 'dark'

export interface SplitThemeTrees<T = Record<string, unknown>> {
  base: T | null
  light: T | null
  dark: T | null
}

export function resolveTheme<T = Record<string, unknown>>(tree: unknown, mode: ThemeMode): T
export function splitThemeModes<T = Record<string, unknown>>(tree: unknown): SplitThemeTrees<T>
export function collectThemedPaths(tree: unknown): Set<string>
