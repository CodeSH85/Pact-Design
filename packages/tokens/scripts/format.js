import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { stringifyTokens } from '../utils/token.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const SRC_DIR = path.resolve(__dirname, '..', 'src')
const checkOnly = process.argv.includes('--check')

function walkJsonFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      walkJsonFiles(fullPath, out)
    } else if (entry.name.endsWith('.json')) {
      out.push(fullPath)
    }
  }
  return out.sort()
}

const files = walkJsonFiles(SRC_DIR)
const unformatted = []

for (const filePath of files) {
  const current = fs.readFileSync(filePath, 'utf-8')
  const parsed = JSON.parse(current)
  const expected = `${stringifyTokens(parsed)}\n`

  if (current !== expected) {
    const relPath = path.relative(path.resolve(__dirname, '..'), filePath)
    if (checkOnly) {
      unformatted.push(relPath)
    } else {
      fs.writeFileSync(filePath, expected, 'utf-8')
      console.log(`formatted ${relPath}`)
    }
  }
}

if (checkOnly && unformatted.length > 0) {
  console.error(`Unformatted token JSON files:\n${unformatted.map((f) => `  - ${f}`).join('\n')}`)
  console.error('Run "pnpm --filter @pact-design/tokens format" to fix.')
  process.exit(1)
}
