import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { isDtcgToken, isThemedToken, tokens } from '../src/index.ts'
import {
  dimensionToPx,
  flattenTokenFiles,
  isTokenNode,
  parseTokenRef,
  resolveTokenValue
} from '../utils/token.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT_DIR = path.resolve(__dirname, '..')
const BUILD_DIR = path.join(ROOT_DIR, 'build')

function loadEmittedJsonFiles() {
  const files = {}

  function walk(dir, relPrefix = '') {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name)
      const relPath = relPrefix ? `${relPrefix}/${entry.name}` : entry.name
      if (entry.isDirectory()) {
        walk(fullPath, relPath)
      } else if (entry.name.endsWith('.json')) {
        files[relPath] = JSON.parse(fs.readFileSync(fullPath, 'utf-8'))
      }
    }
  }

  walk(BUILD_DIR)
  return files
}

describe('@pact-design/tokens W3C DTCG JSON Build Contract', () => {
  const files = loadEmittedJsonFiles()

  it('emits pure DTCG JSON files mirroring src/ global, system, and component structure', () => {
    const expectedFiles = [
      'global/border.json',
      'global/color.json',
      'global/elevation.json',
      'global/layout.json',
      'global/motion.json',
      'global/opacity.json',
      'global/radius.json',
      'global/sizing.json',
      'global/spacing.json',
      'global/typography.json',
      'system/border.json',
      'system/color.json',
      'system/color.light.json',
      'system/color.dark.json',
      'system/elevation.json',
      'system/layout.json',
      'system/motion.json',
      'system/opacity.json',
      'system/opacity.light.json',
      'system/opacity.dark.json',
      'system/radius.json',
      'system/sizing.json',
      'system/spacing.json',
      'system/typography.json',
      'component/alert.json',
      'component/badge.json',
      'component/button.json',
      'component/checkbox.json',
      'component/chip.json',
      'component/disclosure.json',
      'component/field.json',
      'component/modal.dark.json',
      'component/modal.json',
      'component/modal.light.json',
      'component/popover.json',
      'component/radio.json',
      'component/switch.json',
      'component/tab.json',
      'component/table.json',
      'component/toast.json'
    ].sort()

    assert.deepEqual(Object.keys(files).sort(), expectedFiles)
  })

  it('flattens cleanly without duplicate ids or missing $type and resolves every alias in Light and Dark', () => {
    for (const mode of ['light', 'dark']) {
      const { tokens: flat, issues } = flattenTokenFiles(files, mode)
      assert.deepEqual(issues, [], `Unexpected flatten issues in ${mode}: ${JSON.stringify(issues)}`)
      assert.ok(flat.size > 0, `Expected non-empty token catalog in ${mode}`)

      for (const token of flat.values()) {
        const resolved = resolveTokenValue(token.node.$value, flat, [token.id])
        assert.notEqual(resolved, undefined, `Resolved undefined for ${token.id} (${mode})`)

        // Validate any alias inside org.pact.* extensions too
        const ext = token.node.$extensions
        if (ext && typeof ext === 'object') {
          for (const [extKey, extVal] of Object.entries(ext)) {
            const extRef = parseTokenRef(extVal)
            if (extRef) {
              const extResolved = resolveTokenValue(extVal, flat, [token.id])
              assert.notEqual(
                extResolved,
                undefined,
                `Unresolved extension ${extKey} on ${token.id} (${mode})`
              )
            }
          }
        }
      }
    }
  })

  it('maintains 100% token key and $type parity between *.light.json and *.dark.json', () => {
    const lightFiles = Object.keys(files).filter((f) => f.endsWith('.light.json'))
    assert.ok(lightFiles.length > 0, 'Expected themed *.light.json files')

    for (const lightFile of lightFiles) {
      const darkFile = lightFile.replace(/\.light\.json$/, '.dark.json')
      assert.ok(darkFile in files, `Missing dark counterpart for ${lightFile}: ${darkFile}`)

      const lightFlat = flattenTokenFiles({ [lightFile]: files[lightFile] }, 'light').tokens
      const darkFlat = flattenTokenFiles({ [darkFile]: files[darkFile] }, 'dark').tokens

      assert.deepEqual(
        [...darkFlat.keys()].sort(),
        [...lightFlat.keys()].sort(),
        `Key mismatch between ${lightFile} and ${darkFile}`
      )

      for (const [id, lightTok] of lightFlat.entries()) {
        assert.equal(
          darkFlat.get(id)?.type,
          lightTok.type,
          `$type mismatch on ${id} between ${lightFile} and ${darkFile}`
        )
      }
    }
  })

  it('keeps DTCG JSON platform-agnostic ($value before $type, no CSS syntax, only org.pact.* extensions)', () => {
    const badOrder = []
    const badExtensions = []
    const cssLeakage = []

    function inspectJson(node, trail) {
      if (isTokenNode(node)) {
        const keys = Object.keys(node)
        if (keys.indexOf('$value') > keys.indexOf('$type')) {
          badOrder.push(trail)
        }
        if ('$extensions' in node) {
          for (const extKey of Object.keys(node.$extensions)) {
            if (!extKey.startsWith('org.pact.')) {
              badExtensions.push(`${trail} -> ${extKey}`)
            }
          }
        }
        const serializedVal = typeof node.$value === 'string' ? node.$value : JSON.stringify(node.$value)
        if (/var\(--|color-mix\(/.test(serializedVal)) {
          cssLeakage.push(`${trail} -> ${serializedVal}`)
        }
        return
      }
      if (node && typeof node === 'object' && !Array.isArray(node)) {
        for (const [k, v] of Object.entries(node)) {
          inspectJson(v, trail ? `${trail}.${k}` : k)
        }
      }
    }

    for (const [file, json] of Object.entries(files)) {
      inspectJson(json, file)
    }

    // Also inspect TS source tree directly
    function inspectSource(node, trail) {
      if (isThemedToken(node)) {
        inspectSource(node.light, `${trail}[light]`)
        inspectSource(node.dark, `${trail}[dark]`)
        return
      }
      if (isDtcgToken(node)) {
        if ('$extensions' in node) {
          for (const extKey of Object.keys(node.$extensions)) {
            if (!extKey.startsWith('org.pact.')) {
              badExtensions.push(`src:${trail} -> ${extKey}`)
            }
          }
        }
        return
      }
      if (node && typeof node === 'object') {
        for (const [k, v] of Object.entries(node)) {
          inspectSource(v, trail ? `${trail}.${k}` : k)
        }
      }
    }
    inspectSource(tokens, '')

    assert.deepEqual(badOrder, [], `Tokens with $type before $value:\n${badOrder.join('\n')}`)
    assert.deepEqual(badExtensions, [], `Disallowed $extensions keys:\n${badExtensions.join('\n')}`)
    assert.deepEqual(cssLeakage, [], `CSS-specific syntax leaked into DTCG JSON:\n${cssLeakage.join('\n')}`)
  })

  it('emits monotonic layout breakpoints and container widths', () => {
    const { tokens: flat } = flattenTokenFiles(files, 'light')
    const expectedBreakpoints = [
      ['sm', 640],
      ['md', 768],
      ['lg', 1024],
      ['xl', 1280],
      ['2xl', 1536]
    ]
    const expectedContainers = [
      ['xs', 320],
      ['sm', 384],
      ['md', 448],
      ['lg', 512],
      ['xl', 576],
      ['2xl', 672],
      ['3xl', 768]
    ]

    let prevPx = 0
    for (const [key, expectedPx] of expectedBreakpoints) {
      const tok = flat.get(`pd.system.layout.breakpoint.${key}`)
      assert.ok(tok, `Missing pd.system.layout.breakpoint.${key}`)
      const pxVal = dimensionToPx(resolveTokenValue(tok.node.$value, flat, [tok.id]))
      assert.equal(pxVal, expectedPx)
      assert.ok(pxVal > prevPx, `Expected breakpoint ${key} (${pxVal}) > ${prevPx}`)
      prevPx = pxVal
    }

    prevPx = 0
    for (const [key, expectedPx] of expectedContainers) {
      const tok = flat.get(`pd.system.layout.container.${key}`)
      assert.ok(tok, `Missing pd.system.layout.container.${key}`)
      const pxVal = dimensionToPx(resolveTokenValue(tok.node.$value, flat, [tok.id]))
      assert.equal(pxVal, expectedPx)
      assert.ok(pxVal > prevPx, `Expected container ${key} (${pxVal}) > ${prevPx}`)
      prevPx = pxVal
    }
  })
})
