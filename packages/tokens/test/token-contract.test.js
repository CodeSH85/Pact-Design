import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import Ajv from 'ajv'
import { oklchToHex } from '../utils/color.js'
import {
  collectTokenRefs,
  dimensionToPx,
  flattenTokenFiles,
  isTokenNode,
  parseTokenRef,
  resolveTokenValue,
  SHADOW_PROPS,
  stringifyTokens,
  TYPOGRAPHY_PROPS
} from '../utils/token.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT_DIR = path.resolve(__dirname, '..')
const SRC_DIR = path.join(ROOT_DIR, 'src')
const SCHEMA_PATH = path.join(ROOT_DIR, 'schemas/dtcg-2025.10-format.json')

const DTCG_RESERVED_KEYS = new Set([
  '$value',
  '$type',
  '$description',
  '$deprecated',
  '$extensions',
  '$root',
  '$schema'
])

const LEGACY_CAMEL_KEYS = new Set(['coolGray', 'warmGray'])

const COMPOSITE_PROP_SCHEMAS = {
  typography: TYPOGRAPHY_PROPS,
  shadow: SHADOW_PROPS
}

function loadTokenJsonFiles() {
  const files = {}
  const rawFiles = {}

  function walk(dir, relPrefix = '') {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name)
      const relPath = relPrefix ? `${relPrefix}/${entry.name}` : entry.name
      if (entry.isDirectory()) {
        walk(fullPath, relPath)
      } else if (entry.name.endsWith('.json')) {
        const raw = fs.readFileSync(fullPath, 'utf-8')
        rawFiles[relPath] = raw
        files[relPath] = JSON.parse(raw)
      }
    }
  }

  walk(SRC_DIR)
  return { files, rawFiles }
}

function createDtcgValidator() {
  const schema = JSON.parse(fs.readFileSync(SCHEMA_PATH, 'utf-8'))

  // Workaround for upstream W3C DTCG 2025.10 schema bug (design-tokens/community-group#448, #449):
  // curlyBraceReference omits the valid trailing `.$root` segment allowed by the 2025.10 spec.
  schema.definitions.curlyBraceReference.pattern =
    '^\\{[^${}.][^{}.]*(\\.[^${}.][^{}.]*)*(\\.\\$root)?\\}$'

  const ajv = new Ajv({
    allErrors: true,
    strict: false,
    formats: {
      'uri-reference': true,
      'json-pointer-uri-fragment': true
    }
  })

  return { ajv, validate: ajv.compile(schema) }
}

describe('@pact-design/tokens W3C DTCG JSON Contract', () => {
  const { files, rawFiles } = loadTokenJsonFiles()

  it('contains pure DTCG JSON files across global, system, and component tiers', () => {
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
      'system/sizing.comfortable.json',
      'system/sizing.compact.json',
      'system/spacing.json',
      'system/spacing.comfortable.json',
      'system/spacing.compact.json',
      'system/typography.json',
      'component/alert.json',
      'component/badge.json',
      'component/button.json',
      'component/checkbox.json',
      'component/chip.json',
      'component/disclosure.json',
      'component/field.json',
      'component/modal.json',
      'component/panel.json',
      'component/popover.json',
      'component/radio.json',
      'component/slider.json',
      'component/switch.json',
      'component/tab.json',
      'component/table.json',
      'component/toast.json',
      'component/tooltip.json'
    ].sort()

    assert.deepEqual(Object.keys(files).sort(), expectedFiles)
  })

  it('validates every token JSON file against the official W3C DTCG 2025.10 Format Schema', () => {
    const { ajv, validate } = createDtcgValidator()
    const failures = []

    for (const [file, json] of Object.entries(files)) {
      if (!validate(json)) {
        const details = ajv.errorsText(validate.errors, { separator: '\n  ' })
        failures.push(`${file}:\n  ${details}`)
      }
    }

    assert.deepEqual(failures, [], `DTCG 2025.10 schema validation failed:\n${failures.join('\n')}`)
  })

  it('flattens cleanly without duplicate ids or missing $type and resolves every alias in every theme and density', () => {
    const modeDensities = [
      ['light', 'comfortable'],
      ['dark', 'comfortable'],
      ['light', 'compact'],
      ['dark', 'compact']
    ]
    for (const [mode, density] of modeDensities) {
      const { tokens: flat, issues } = flattenTokenFiles(files, mode, density)
      assert.deepEqual(issues, [], `Unexpected flatten issues in ${mode}/${density}: ${JSON.stringify(issues)}`)
      assert.ok(flat.size > 0, `Expected non-empty token catalog in ${mode}/${density}`)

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

  it('enforces alias $type compatibility for direct, composite, and extension references', () => {
    const mismatches = []

    for (const [mode, density] of [['light', 'comfortable'], ['dark', 'comfortable'], ['light', 'compact'], ['dark', 'compact']]) {
      const { tokens: flat } = flattenTokenFiles(files, mode, density)

      for (const token of flat.values()) {
        const val = token.node.$value
        const directRef = parseTokenRef(val)

        if (directRef) {
          const target = flat.get(directRef)
          if (target && target.type !== token.type) {
            mismatches.push(
              `[${mode}] ${token.id} ($type: ${token.type}) -> {${directRef}} ($type: ${target.type})`
            )
          }
        } else if (val && typeof val === 'object' && !Array.isArray(val)) {
          const propSchema = COMPOSITE_PROP_SCHEMAS[token.type]
          if (propSchema) {
            for (const [prop, subVal] of Object.entries(val)) {
              const subRef = parseTokenRef(subVal)
              const expectedType = propSchema[prop]?.type
              if (subRef && expectedType) {
                const target = flat.get(subRef)
                if (target && target.type !== expectedType) {
                  mismatches.push(
                    `[${mode}] ${token.id}.${prop} (expected ${expectedType}) -> {${subRef}} ($type: ${target.type})`
                  )
                }
              }
            }
          }
        }

        const alphaExt = token.node.$extensions?.['org.pact.alpha']
        const alphaRef = parseTokenRef(alphaExt)
        if (alphaRef) {
          const target = flat.get(alphaRef)
          if (target && target.type !== 'number') {
            mismatches.push(
              `[${mode}] ${token.id}.$extensions["org.pact.alpha"] (expected number) -> {${alphaRef}} ($type: ${target.type})`
            )
          }
        }
      }
    }

    assert.deepEqual(mismatches, [], `Alias $type mismatches:\n${mismatches.join('\n')}`)
  })

  it('enforces strict unidirectional 3-tier dependencies (global -> system -> component)', () => {
    const violations = []

    for (const [mode, density] of [['light', 'comfortable'], ['dark', 'comfortable'], ['light', 'compact'], ['dark', 'compact']]) {
      const { tokens: flat } = flattenTokenFiles(files, mode, density)

      for (const token of flat.values()) {
        const tier = token.path[1]
        const rawVal = token.node.$value
        const valueRefs = collectTokenRefs(rawVal)
        const extRefs = token.node.$extensions ? collectTokenRefs(token.node.$extensions) : []
        const allRefs = [...valueRefs, ...extRefs]

        if (tier === 'global') {
          if (allRefs.length > 0) {
            violations.push(`[${mode}] global token ${token.id} must not use aliases: ${allRefs.join(', ')}`)
          }
          continue
        }

        // System & Component tiers must use aliases (no raw literals)
        const leafValues = rawVal && typeof rawVal === 'object' && !Array.isArray(rawVal)
          ? Object.values(rawVal)
          : [rawVal]
        for (const leaf of leafValues) {
          if (!parseTokenRef(leaf)) {
            violations.push(`[${mode}] ${tier} token ${token.id} contains raw literal value: ${JSON.stringify(leaf)}`)
          }
        }

        if (tier === 'system') {
          for (const ref of allRefs) {
            if (!ref.startsWith('pd.global.') && !ref.startsWith('pd.system.')) {
              violations.push(`[${mode}] system token ${token.id} references disallowed tier {${ref}}`)
            }
          }
        } else if (tier === 'component') {
          for (const ref of allRefs) {
            if (!ref.startsWith('pd.system.')) {
              violations.push(`[${mode}] component token ${token.id} must reference pd.system.* only, got {${ref}}`)
            }
          }
        }
      }
    }

    assert.deepEqual(violations, [], `Tier dependency violations:\n${violations.join('\n')}`)
  })

  it('maintains 100% token key and $type parity between *.light.json and *.dark.json', () => {
    const lightFiles = Object.keys(files).filter((f) => f.endsWith('.light.json'))
    const darkFiles = Object.keys(files).filter((f) => f.endsWith('.dark.json'))
    assert.ok(lightFiles.length > 0, 'Expected themed *.light.json files')
    assert.equal(darkFiles.length, lightFiles.length, 'Mismatched count of *.light.json and *.dark.json files')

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

  it('keeps *.comfortable.json and *.compact.json in key parity and limited to the density surface', () => {
    const DENSITY_SURFACE = ['pd.system.size.control.', 'pd.system.size.row.', 'pd.system.spacing.control.']
    const comfortableFiles = Object.keys(files).filter((f) => f.endsWith('.comfortable.json'))
    assert.ok(comfortableFiles.length > 0, 'Expected density *.comfortable.json files')

    for (const comfortableFile of comfortableFiles) {
      const compactFile = comfortableFile.replace(/\.comfortable\.json$/, '.compact.json')
      assert.ok(compactFile in files, `Missing compact counterpart for ${comfortableFile}: ${compactFile}`)

      const comfortable = flattenTokenFiles({ [comfortableFile]: files[comfortableFile] }, null, 'comfortable').tokens
      const compact = flattenTokenFiles({ [compactFile]: files[compactFile] }, null, 'compact').tokens
      assert.deepEqual([...compact.keys()].sort(), [...comfortable.keys()].sort(), `Key mismatch: ${compactFile}`)

      const outside = [...comfortable.keys()].filter((id) => !DENSITY_SURFACE.some((prefix) => id.startsWith(prefix)))
      assert.deepEqual(outside, [], `Density files may only define ${DENSITY_SURFACE.join(', ')}`)
    }
    const compactOnly = Object.keys(files).filter(
      (f) => f.endsWith('.compact.json') && !(f.replace(/\.compact\.json$/, '.comfortable.json') in files)
    )
    assert.deepEqual(compactOnly, [], 'Every *.compact.json needs a *.comfortable.json counterpart')
  })

  it('makes compact density no larger than comfortable and keeps controls at the 24px WCAG 2.5.8 minimum', () => {
    const comfortable = flattenTokenFiles(files, 'light', 'comfortable').tokens
    const compact = flattenTokenFiles(files, 'light', 'compact').tokens
    const px = (flat, id) => dimensionToPx(resolveTokenValue(flat.get(id).node.$value, flat, [id]))

    const problems = []
    for (const id of compact.keys()) {
      if (!/^pd\.system\.(size\.(control|row)|spacing\.control)\./.test(id)) continue
      const small = px(compact, id)
      const large = px(comfortable, id)
      if (small > large) problems.push(`${id}: compact ${small}px > comfortable ${large}px`)
      if (/^pd\.system\.size\.(control|row)\./.test(id) && small < 24) {
        problems.push(`${id}: compact ${small}px is below the 24px minimum target size`)
      }
    }
    assert.deepEqual(problems, [])
  })

  it('enforces key naming hygiene and valid DTCG reserved properties', () => {
    const badKeys = []

    function inspectKeys(node, trail) {
      if (!node || typeof node !== 'object' || Array.isArray(node)) return

      const isLeaf = isTokenNode(node)
      for (const [key, val] of Object.entries(node)) {
        const nextTrail = trail ? `${trail}.${key}` : key

        if (key.startsWith('$')) {
          if (!DTCG_RESERVED_KEYS.has(key)) {
            badKeys.push(`Unknown $-prefixed key: ${nextTrail}`)
          }
          if (key === '$root') {
            inspectKeys(val, nextTrail)
          }
          continue
        }

        if (isLeaf) {
          badKeys.push(`Sibling key alongside $value: ${nextTrail}`)
          continue
        }

        if (!/^[a-z0-9-]+$/.test(key) && !LEGACY_CAMEL_KEYS.has(key)) {
          badKeys.push(`Non-kebab-case key: ${nextTrail}`)
        }
        inspectKeys(val, nextTrail)
      }
    }

    for (const [file, json] of Object.entries(files)) {
      inspectKeys(json, file)
    }

    assert.deepEqual(badKeys, [], `Key naming violations:\n${badKeys.join('\n')}`)
  })

  it('keeps OKLCH color components and hex fallbacks in sync', () => {
    const mismatches = []
    const { tokens: flat } = flattenTokenFiles(files, 'light')

    for (const token of flat.values()) {
      const val = token.node.$value
      if (
        token.type === 'color' &&
        val &&
        typeof val === 'object' &&
        val.colorSpace === 'oklch' &&
        Array.isArray(val.components)
      ) {
        const expectedHex = oklchToHex(...val.components)
        if (val.hex !== expectedHex) {
          mismatches.push(`${token.id}: expected hex ${expectedHex}, got ${val.hex}`)
        }
      }
    }

    assert.deepEqual(mismatches, [], `OKLCH <-> Hex mismatches:\n${mismatches.join('\n')}`)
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

    assert.deepEqual(badOrder, [], `Tokens with $type before $value:\n${badOrder.join('\n')}`)
    assert.deepEqual(badExtensions, [], `Disallowed $extensions keys:\n${badExtensions.join('\n')}`)
    assert.deepEqual(cssLeakage, [], `CSS-specific syntax leaked into DTCG JSON:\n${cssLeakage.join('\n')}`)
  })

  it('maintains canonical formatting via stringifyTokens across all source JSON files', () => {
    const unformatted = []

    for (const [file, raw] of Object.entries(rawFiles)) {
      const expected = `${stringifyTokens(files[file])}\n`
      if (raw !== expected) {
        unformatted.push(file)
      }
    }

    assert.deepEqual(
      unformatted,
      [],
      `Unformatted token JSON files (run "pnpm --filter @pact-design/tokens format"):\n${unformatted.join('\n')}`
    )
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
