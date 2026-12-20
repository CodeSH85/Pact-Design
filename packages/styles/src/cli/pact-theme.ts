#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { compileTheme } from '../theme/compile.ts'
import type { PactThemeConfig, ThemeAuditMode } from '../theme/types.ts'

interface CliArgs {
  command: string | undefined
  configPath: string | undefined
  outPath: string | undefined
  scope: string | undefined
  layered: boolean | undefined
  audit: ThemeAuditMode | undefined
  help: boolean
}

function parseArgs(argv: string[]): CliArgs {
  const result: CliArgs = {
    command: undefined,
    configPath: undefined,
    outPath: undefined,
    scope: undefined,
    layered: undefined,
    audit: undefined,
    help: false
  }

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '-h' || arg === '--help') {
      result.help = true
    } else if (arg === '-c' || arg === '--config') {
      result.configPath = argv[++i]
    } else if (arg === '-o' || arg === '--out') {
      result.outPath = argv[++i]
    } else if (arg === '--scope') {
      result.scope = argv[++i]
    } else if (arg === '--layered') {
      result.layered = true
    } else if (arg === '--no-layered') {
      result.layered = false
    } else if (arg === '--audit') {
      const mode = argv[++i]
      if (mode !== 'error' && mode !== 'warn' && mode !== 'off') {
        throw new Error(`Invalid --audit mode "${mode}". Expected "error", "warn", or "off".`)
      }
      result.audit = mode
    } else if (!arg.startsWith('-') && !result.command) {
      result.command = arg
    } else {
      throw new Error(`Unknown argument: ${arg}`)
    }
  }

  return result
}

function printHelp(): void {
  process.stdout.write(`Usage: pact-theme build --config <file> --out <file> [options]

Options:
  -c, --config <file>          Path to a PactThemeConfig JSON file (required)
  -o, --out <file>             Output CSS file path (prints to stdout if omitted)
      --scope <selector>       Scope emitted variables to a CSS selector (e.g. [data-brand="ocean"])
      --layered                Wrap emitted variables in @layer pact.tokens
      --audit <mode>           Contrast/hue audit mode: error (default), warn, or off
  -h, --help                   Show this help message
`)
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2))

  if (args.help || !args.command) {
    printHelp()
    return
  }

  if (args.command !== 'build') {
    throw new Error(`Unknown command "${args.command}". Supported command: build`)
  }

  if (!args.configPath) {
    throw new Error('Missing required option: --config <file>')
  }

  const resolvedConfigPath = path.resolve(process.cwd(), args.configPath)
  const rawConfig = JSON.parse(fs.readFileSync(resolvedConfigPath, 'utf-8')) as PactThemeConfig

  const mergedConfig: PactThemeConfig = {
    ...rawConfig,
    ...(args.scope !== undefined ? { scope: args.scope } : {}),
    ...(args.layered !== undefined ? { layered: args.layered } : {}),
    ...(args.audit !== undefined ? { audit: args.audit } : {})
  }

  const result = await compileTheme(mergedConfig)

  if (!result.audit.ok && mergedConfig.audit === 'warn') {
    process.stderr.write(
      `[pact-theme] Contrast/hue audit warnings (${result.audit.issues.length}):\n` +
      result.audit.issues.map((issue) => `  - [${issue.rule}] ${issue.message}`).join('\n') +
      '\n'
    )
  }

  if (args.outPath) {
    const resolvedOutPath = path.resolve(process.cwd(), args.outPath)
    fs.mkdirSync(path.dirname(resolvedOutPath), { recursive: true })
    fs.writeFileSync(resolvedOutPath, result.css, 'utf-8')
    process.stdout.write(`[pact-theme] Wrote ${path.relative(process.cwd(), resolvedOutPath)}\n`)
  } else {
    process.stdout.write(result.css)
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error)
  process.stderr.write(`[pact-theme] Error: ${message}\n`)
  process.exit(1)
})
