import { buildTokensFromFiles, type TokenBuildResult } from '../src/theme/compile.ts'
import { loadDefaultTokenFiles } from '../src/theme/resolve.ts'

export type { TokenBuildResult }

export async function buildTokens(tokensDir: string): Promise<TokenBuildResult> {
  return buildTokensFromFiles(loadDefaultTokenFiles(tokensDir))
}
