import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { compileTheme } from '../build/lib/theme/index.js'
import { pactThemePlugin } from '../build/lib/vite/index.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '..')
const CLI_PATH = path.join(ROOT_DIR, 'build/lib/cli/pact-theme.js')

describe('@pact-design/styles Build-Time Theme Compiler', () => {
  it('compiles the default theme cleanly with zero system palette indirection', async() => {
    const res = await compileTheme({})
    assert.equal(res.audit.ok, true)
    assert.deepEqual(res.audit.issues, [])
    assert.doesNotMatch(res.css, /--pd-system-color-palette-/)
    assert.match(res.lightCss, /--pd-system-color-bg-primary-solid:\s*var\(--pd-global-color-indigo-700\)/)
    assert.match(res.darkCss, /--pd-system-color-bg-primary-solid:\s*var\(--pd-global-color-indigo-800\)/)
  })

  it('remaps built-in semantic roles and neutral surfaces while passing contrast and hue audits', async() => {
    const res = await compileTheme({
      name: 'ocean',
      colors: {
        primary: 'blue',
        secondary: 'purple',
        neutral: 'coolGray'
      }
    })
    assert.equal(res.audit.ok, true)
    assert.match(res.lightCss, /--pd-system-color-bg-primary-solid:\s*var\(--pd-global-color-blue-700\)/)
    assert.match(res.darkCss, /--pd-system-color-bg-primary-solid:\s*var\(--pd-global-color-blue-800\)/)
    assert.match(res.lightCss, /--pd-system-color-bg-secondary-solid:\s*var\(--pd-global-color-purple-700\)/)
    assert.match(res.lightCss, /--pd-system-color-bg-base:\s*var\(--pd-global-color-cool-gray-50\)/)
    assert.match(res.darkCss, /--pd-system-color-bg-base:\s*var\(--pd-global-color-cool-gray-1300\)/)
    assert.match(res.lightCss, /--pd-system-color-bg-neutral-solid:\s*var\(--pd-global-color-cool-gray-200\)/)
    assert.match(res.lightCss, /--pd-system-color-fg-neutral-on-solid:\s*var\(--pd-global-color-cool-gray-1300\)/)
    assert.match(res.darkCss, /--pd-system-color-bg-neutral-solid:\s*var\(--pd-global-color-cool-gray-800\)/)
    assert.match(res.darkCss, /--pd-system-color-fg-neutral-on-solid:\s*var\(--pd-global-color-white\)/)
  })

  it('emits minimal diff-only scoped CSS for multi-theme builds', async() => {
    const res = await compileTheme({
      name: 'forest',
      scope: '[data-brand="forest"]',
      colors: {
        primary: 'cyan',
        secondary: 'purple',
        neutral: { tintHue: 155 }
      }
    })
    assert.equal(res.audit.ok, true)
    assert.match(res.css, /\[data-brand="forest"\]/)
    assert.match(res.css, /\[data-brand="forest"\]\[data-theme="dark"\]/)
    assert.match(res.globalCss, /--pd-global-color-custom-neutral-700:/)
    assert.doesNotMatch(res.globalCss, /--pd-global-color-indigo-700:/)
    assert.doesNotMatch(res.lightCss, /--pd-system-color-bg-danger-solid:/)
  })

  it('auto-selects bright solid steps and dark ink for high-luminance custom palettes', async() => {
    const res = await compileTheme({
      name: 'amber-brand',
      scope: '[data-brand="amber"]',
      colors: {
        primary: {
          steps: {
            100: '#fef7dd',
            200: '#feedaf',
            300: '#fcd975',
            400: '#fec92f',
            500: '#f2bb25',
            600: '#e6ad1b',
            700: '#966702',
            800: '#7c4f02',
            900: '#623e01',
            1000: '#4e3207',
            1100: '#3b2609',
            1200: '#2b1d0a',
            1300: '#1f160b'
          }
        },
        secondary: 'purple',
        warning: {
          steps: {
            100: '#fbf3ee',
            200: '#f7e4d8',
            300: '#fcc8a9',
            400: '#fda16c',
            500: '#f7701c',
            600: '#d0540b',
            700: '#bc4602',
            800: '#993501',
            900: '#782a04',
            1000: '#60240a',
            1100: '#471c0b',
            1200: '#35160b',
            1300: '#24130c'
          },
          solidMode: 'standard'
        }
      },
      audit: 'warn'
    })

    assert.match(res.systemCss, /--pd-system-color-fg-primary-on-solid:\s*var\(--pd-global-color-gray-1300\)/)
    assert.match(res.lightCss, /--pd-system-color-bg-primary-solid:\s*var\(--pd-global-color-custom-primary-400\)/)
    assert.match(res.darkCss, /--pd-system-color-bg-primary-solid:\s*var\(--pd-global-color-custom-primary-400\)/)
    assert.match(res.systemCss, /--pd-system-color-bg-primary-solid-active:\s*var\(--pd-global-color-custom-primary-600\)/)
  })

  it('rejects hue-clashing or low-contrast configurations when audit is "error"', async() => {
    await assert.rejects(
      () => compileTheme({
        name: 'clash',
        colors: { primary: 'red' },
        audit: 'error'
      }),
      /failed contrast\/hue audit/
    )

    const warnResult = await compileTheme({
      name: 'clash-warn',
      colors: { primary: 'red' },
      audit: 'warn'
    })
    assert.equal(warnResult.audit.ok, false)
    assert.ok(warnResult.audit.issues.some((issue) => issue.rule === 'hue-separation'))
  })

  it('supports layered output and arbitrary system token overrides', async() => {
    const res = await compileTheme({
      layered: true,
      overrides: {
        system: {
          radius: {
            sm: { $value: '{pd.global.radius.0}', $type: 'dimension' }
          }
        }
      }
    })
    assert.match(res.css, /^@layer pact\.tokens \{/)
    assert.match(res.systemCss, /--pd-system-radius-sm:\s*var\(--pd-global-radius-0\)/)
  })

  it('runs the pact-theme CLI end-to-end', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pact-theme-cli-'))
    const configPath = path.join(tmpDir, 'pact.theme.json')
    const outPath = path.join(tmpDir, 'theme.css')
    try {
      fs.writeFileSync(
        configPath,
        JSON.stringify({
          name: 'cli-ocean',
          colors: { primary: 'blue', secondary: 'purple', neutral: 'coolGray' }
        }),
        'utf-8'
      )

      execFileSync(process.execPath, [CLI_PATH, 'build', '--config', configPath, '--out', outPath, '--layered'], {
        stdio: 'pipe'
      })

      const css = fs.readFileSync(outPath, 'utf-8')
      assert.match(css, /^@layer pact\.tokens \{/)
      assert.match(css, /--pd-system-color-bg-primary-solid:\s*var\(--pd-global-color-blue-700\)/)
      assert.match(css, /--pd-system-color-bg-base:\s*var\(--pd-global-color-cool-gray-50\)/)
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true })
    }
  })

  it('exposes compiled themes through pactThemePlugin virtual CSS module', async() => {
    const plugin = pactThemePlugin({
      themes: [
        {
          name: 'ocean',
          scope: '[data-brand="ocean"]',
          colors: { primary: 'blue', secondary: 'purple', neutral: { tintHue: 250 } }
        }
      ]
    })

    const resolvedId = plugin.resolveId('virtual:pact-theme.css')
    assert.equal(resolvedId, '\0virtual:pact-theme.css')
    assert.equal(plugin.resolveId('other.css'), undefined)

    const css = await plugin.load(resolvedId)
    assert.ok(css && css.includes('[data-brand="ocean"]'))
    assert.ok(css.includes('--pd-system-color-bg-primary-solid: var(--pd-global-color-blue-700)'))
  })
})
