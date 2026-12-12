import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { rolldown } from 'rolldown'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PACKAGE_DIR = path.resolve(__dirname, '..')
const DIST_DIR = path.join(PACKAGE_DIR, 'dist')

async function bundleBreakpoints(): Promise<void> {
  const breakpointsJsPath = path.join(DIST_DIR, 'utils', 'breakpoints.js')
  if (!fs.existsSync(breakpointsJsPath)) return

  const bundle = await rolldown({
    input: breakpointsJsPath,
    treeshake: true
  })

  await bundle.write({
    file: breakpointsJsPath,
    format: 'es',
    sourcemap: false
  })

  await bundle.close()

  const mapPath = `${breakpointsJsPath}.map`
  if (fs.existsSync(mapPath)) {
    fs.rmSync(mapPath)
  }
}

export async function buildCore(): Promise<void> {
  fs.rmSync(DIST_DIR, { recursive: true, force: true })

  const tscBin = path.join(PACKAGE_DIR, 'node_modules/.bin/tsc')
  execFileSync(tscBin, ['-p', path.join(PACKAGE_DIR, 'tsconfig.build.json')], {
    cwd: PACKAGE_DIR,
    stdio: 'inherit'
  })

  // Inline canonical DTCG layout JSON so consumers have zero runtime dependency on @pact-design/tokens
  await bundleBreakpoints()
}

await buildCore()
