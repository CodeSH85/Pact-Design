import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { tokens } from '../src/index.ts'
import { splitThemeModes } from '../utils/theme.js'
import { stringifyTokens } from '../utils/token.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PACKAGE_DIR = path.resolve(__dirname, '..')
const BUILD_DIR = path.join(PACKAGE_DIR, 'build')

/**
 * Maps canonical token domain keys to their source filenames so `build/` mirrors `src/`.
 */
const DOMAIN_TO_FILENAME: Record<string, string> = {
  font: 'typography',
  size: 'sizing'
}

function writeJsonFile(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.writeFileSync(filePath, `${stringifyTokens(data)}\n`, 'utf-8')
}

function emitTier(tier: 'global' | 'system' | 'component', tierTree: Record<string, unknown>): void {
  const tierDir = path.join(BUILD_DIR, tier)

  for (const [domain, domainTree] of Object.entries(tierTree)) {
    const fileStem = tier === 'component' ? domain : (DOMAIN_TO_FILENAME[domain] ?? domain)
    const wrapped = { pd: { [tier]: { [domain]: domainTree } } }
    const { base, light, dark } = splitThemeModes(wrapped)

    if (base) {
      writeJsonFile(path.join(tierDir, `${fileStem}.json`), base)
    }
    if (light && dark) {
      writeJsonFile(path.join(tierDir, `${fileStem}.light.json`), light)
      writeJsonFile(path.join(tierDir, `${fileStem}.dark.json`), dark)
    }
  }
}

export function buildTokens(): void {
  fs.rmSync(BUILD_DIR, { recursive: true, force: true })

  emitTier('global', tokens.pd.global)
  emitTier('system', tokens.pd.system)
  emitTier('component', tokens.pd.component)
}

buildTokens()
