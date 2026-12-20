import fs from 'node:fs'
import path from 'node:path'
import { compileTheme } from '../theme/compile.ts'
import type { PactThemeConfig } from '../theme/types.ts'

export interface PactThemePluginOptions {
  /** Single inline theme configuration. */
  config?: PactThemeConfig
  /** Path to a JSON theme configuration file (watched in dev mode for HMR). */
  configPath?: string
  /** Multiple pre-compiled themes (each entry typically specifies `scope`, e.g. `[data-brand="ocean"]`). */
  themes?: ReadonlyArray<PactThemeConfig>
  /** Virtual CSS module specifier imported by application code (default: `virtual:pact-theme.css`). */
  virtualModuleId?: string
}

interface MinimalViteDevServer {
  watcher: {
    add: (paths: string | string[]) => void
    on: (event: string, listener: (filePath: string) => void) => void
  }
  moduleGraph: {
    getModuleById: (id: string) => unknown
    invalidateModule: (mod: unknown) => void
  }
  ws: {
    send: (payload: { type: string }) => void
  }
}

export interface PactVitePlugin {
  name: string
  resolveId: (id: string) => string | undefined
  load: (id: string) => Promise<string | undefined>
  configureServer?: (server: MinimalViteDevServer) => void
}

async function buildPluginCss(options: PactThemePluginOptions): Promise<string> {
  const configs: PactThemeConfig[] = []

  if (options.configPath) {
    const resolved = path.resolve(options.configPath)
    const fileConfig = JSON.parse(fs.readFileSync(resolved, 'utf-8')) as PactThemeConfig
    configs.push(fileConfig)
  }
  if (options.config) {
    configs.push(options.config)
  }
  if (options.themes) {
    configs.push(...options.themes)
  }

  const chunks: string[] = []
  for (const cfg of configs) {
    const compiled = await compileTheme(cfg)
    if (compiled.css.trim()) {
      chunks.push(compiled.css.trimEnd())
    }
  }
  return chunks.length > 0 ? `${chunks.join('\n\n')}\n` : ''
}

export function pactThemePlugin(options: PactThemePluginOptions): PactVitePlugin {
  const virtualId = options.virtualModuleId ?? 'virtual:pact-theme.css'
  const resolvedVirtualId = `\0${virtualId}`
  const watchedConfigPath = options.configPath ? path.resolve(options.configPath) : null

  return {
    name: 'pact-design-theme',
    resolveId(id) {
      if (id === virtualId) return resolvedVirtualId
      return undefined
    },
    async load(id) {
      if (id !== resolvedVirtualId) return undefined
      return buildPluginCss(options)
    },
    configureServer(server) {
      if (!watchedConfigPath) return
      server.watcher.add(watchedConfigPath)
      server.watcher.on('change', (changedPath) => {
        if (path.resolve(changedPath) !== watchedConfigPath) return
        const mod = server.moduleGraph.getModuleById(resolvedVirtualId)
        if (mod) {
          server.moduleGraph.invalidateModule(mod)
        }
        server.ws.send({ type: 'full-reload' })
      })
    }
  }
}

export default pactThemePlugin
