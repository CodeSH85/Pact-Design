interface ImportMeta {
  url: string
}

declare function structuredClone<T>(value: T): T

declare const Buffer: {
  from(data: Uint8Array | string, encoding?: 'utf-8'): Uint8Array & { toString(encoding: 'utf-8'): string }
}

declare module 'node:child_process' {
  export function execFileSync(
    file: string,
    args?: readonly string[],
    options?: { cwd?: string; stdio?: 'inherit' | 'pipe' }
  ): string | Uint8Array
}

declare module 'node:fs' {
  export interface Dirent {
    name: string
    isDirectory(): boolean
  }
  export function chmodSync(path: string, mode: number | string): void
  export function existsSync(path: string): boolean
  export function mkdirSync(path: string, options?: { recursive?: boolean }): string | undefined
  export function readdirSync(path: string): string[]
  export function readdirSync(path: string, options: { withFileTypes: true }): Dirent[]
  export function readFileSync(path: string, encoding: 'utf-8'): string
  export function rmSync(path: string, options?: { recursive?: boolean; force?: boolean }): void
  export function writeFileSync(path: string, data: string, encoding?: 'utf-8'): void
}

declare module 'node:module' {
  export function createRequire(filename: string | URL): {
    resolve(id: string): string
  }
}

declare module 'node:path' {
  export function dirname(path: string): string
  export function join(...paths: string[]): string
  export function relative(from: string, to: string): string
  export function resolve(...paths: string[]): string
}

declare module 'node:process' {
  const proc: {
    argv: string[]
    cwd(): string
    exit(code?: number): never
    stderr: { write(chunk: string): boolean }
    stdout: { write(chunk: string): boolean }
  }
  export default proc
}

declare module 'node:url' {
  export function fileURLToPath(url: string | URL): string
}
