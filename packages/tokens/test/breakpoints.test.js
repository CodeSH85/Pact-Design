import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseCssVariables } from '../utils/contrast.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT_DIR = path.resolve(__dirname, '..')

const CSS_PATH = path.join(ROOT_DIR, 'build/css/_variables.css')
const META_PATH = path.join(ROOT_DIR, 'build/meta/tokens.json')
const BREAKPOINTS_JS_PATH = path.join(ROOT_DIR, 'build/js/breakpoints.js')
const BREAKPOINTS_DTS_PATH = path.join(ROOT_DIR, 'build/js/breakpoints.d.ts')

describe('@pact-design/tokens Layout Breakpoints & Containers', () => {
  it('emits monotonic viewport breakpoints and container widths in build/js/breakpoints.js', async() => {
    const mod = await import(`${pathToFileURL(BREAKPOINTS_JS_PATH).href}?t=${Date.now()}`)

    assert.deepEqual(mod.breakpointOrder, ['sm', 'md', 'lg', 'xl', '2xl'])
    assert.deepEqual(mod.breakpoints, {
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px'
    })
    assert.deepEqual(mod.breakpointPx, {
      sm: 640,
      md: 768,
      lg: 1024,
      xl: 1280,
      '2xl': 1536
    })

    for (let i = 1; i < mod.breakpointOrder.length; i++) {
      const prev = mod.breakpointPx[mod.breakpointOrder[i - 1]]
      const curr = mod.breakpointPx[mod.breakpointOrder[i]]
      assert.ok(curr > prev, `Expected ${mod.breakpointOrder[i]} (${curr}) > ${mod.breakpointOrder[i - 1]} (${prev})`)
    }

    assert.deepEqual(mod.containerOrder, ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl'])
    assert.deepEqual(mod.containers, {
      xs: '20rem',
      sm: '24rem',
      md: '28rem',
      lg: '32rem',
      xl: '36rem',
      '2xl': '42rem',
      '3xl': '48rem'
    })
    assert.deepEqual(mod.containerPx, {
      xs: 320,
      sm: 384,
      md: 448,
      lg: 512,
      xl: 576,
      '2xl': 672,
      '3xl': 768
    })

    for (let i = 1; i < mod.containerOrder.length; i++) {
      const prev = mod.containerPx[mod.containerOrder[i - 1]]
      const curr = mod.containerPx[mod.containerOrder[i]]
      assert.ok(curr > prev, `Expected container ${mod.containerOrder[i]} (${curr}) > ${mod.containerOrder[i - 1]} (${prev})`)
    }

    assert.equal(mod.minWidth('md'), '(min-width: 768px)')
    assert.equal(mod.minWidth('lg'), '(min-width: 1024px)')
    assert.equal(mod.maxWidth('lg'), '(max-width: 1023.98px)')
    assert.equal(mod.containerMinWidth('sm'), '(min-width: 24rem)')
    assert.throws(() => mod.minWidth('unknown'), RangeError)
    assert.throws(() => mod.maxWidth('unknown'), RangeError)
    assert.throws(() => mod.containerMinWidth('unknown'), RangeError)
  })

  it('maintains parity across CSS variables, tokens.json meta, and breakpoints.d.ts', async() => {
    const css = fs.readFileSync(CSS_PATH, 'utf-8')
    const { lightRaw } = parseCssVariables(css)
    const meta = JSON.parse(fs.readFileSync(META_PATH, 'utf-8'))
    const metaByName = new Map(meta.map((entry) => [entry.name, entry]))
    const mod = await import(`${pathToFileURL(BREAKPOINTS_JS_PATH).href}?t=${Date.now() + 1}`)

    for (const [key, expectedCss] of Object.entries(mod.breakpoints)) {
      const varName = `--pd-system-layout-breakpoint-${key}`
      assert.ok(lightRaw.has(varName), `Expected ${varName} in _variables.css`)
      const metaEntry = metaByName.get(`pd-system-layout-breakpoint-${key}`)
      assert.equal(metaEntry?.value, expectedCss, `Expected meta value parity for ${varName}`)
    }

    for (const [key, expectedCss] of Object.entries(mod.containers)) {
      const varName = `--pd-system-layout-container-${key}`
      assert.ok(lightRaw.has(varName), `Expected ${varName} in _variables.css`)
      const metaEntry = metaByName.get(`pd-system-layout-container-${key}`)
      assert.equal(metaEntry?.value, expectedCss, `Expected meta value parity for ${varName}`)
    }

    const dts = fs.readFileSync(BREAKPOINTS_DTS_PATH, 'utf-8')
    assert.match(dts, /export type BreakpointKey = 'sm' \| 'md' \| 'lg' \| 'xl' \| '2xl'/)
    assert.match(dts, /export type ContainerKey = 'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl' \| '2xl' \| '3xl'/)
  })
})
