import fs from 'node:fs'
import path from 'node:path'
import StyleDictionary from 'style-dictionary'
import type { Config, Dictionary } from 'style-dictionary/types'
import { cssTransformList, customTransforms } from './transforms/dtcg.ts'

function collectJsonFiles(rootDir: string, mode: 'light' | 'dark'): string[] {
  const out: string[] = []
  const excludedSuffix = mode === 'light' ? '.dark.json' : '.light.json'

  function walk(dir: string): void {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        walk(fullPath)
      } else if (entry.name.endsWith('.json') && !entry.name.endsWith(excludedSuffix)) {
        out.push(fullPath)
      }
    }
  }

  walk(rootDir)
  return out.sort()
}

function createConfig(source: string[]): Config {
  return {
    usesDtcg: true,
    source,
    hooks: {
      transforms: customTransforms
    },
    platforms: {
      css: {
        transforms: cssTransformList
      }
    }
  }
}

export async function loadTokenDictionaries(tokensBuildDir: string): Promise<{
  lightDictionary: Dictionary
  darkDictionary: Dictionary
}> {
  const lightSources = collectJsonFiles(tokensBuildDir, 'light')
  const darkSources = collectJsonFiles(tokensBuildDir, 'dark')

  const lightSd = new StyleDictionary(createConfig(lightSources))
  const darkSd = new StyleDictionary(createConfig(darkSources))

  const [lightDictionary, darkDictionary] = await Promise.all([
    lightSd.getPlatformTokens('css'),
    darkSd.getPlatformTokens('css')
  ])

  return { lightDictionary, darkDictionary }
}
