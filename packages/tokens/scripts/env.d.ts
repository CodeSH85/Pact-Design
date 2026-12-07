interface ImportMeta {
  url: string
}

declare module 'node:fs' {
  export function mkdirSync(path: string, options?: { recursive?: boolean }): void
  export function rmSync(path: string, options?: { recursive?: boolean; force?: boolean }): void
  export function writeFileSync(path: string, data: string, encoding?: string): void
}

declare module 'node:path' {
  export function resolve(...paths: string[]): string
  export function dirname(path: string): string
  export function join(...paths: string[]): string
  export const sep: string
}

declare module 'node:url' {
  export function fileURLToPath(url: string | URL): string
}

declare module 'node:process' {
  const process: {
    cwd(): string
    chdir(directory: string): void
    exit(code?: number): never
  }
  export default process
}

declare module '../utils/theme.js' {
  export function collectThemedPaths(tree: unknown): Set<string>
  export function resolveTheme<T = Record<string, unknown>>(tree: unknown, mode: 'light' | 'dark'): T
}

declare module '../utils/token.js' {
  export function stringifyTokens(value: unknown, indent?: string): string
}
