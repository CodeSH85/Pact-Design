import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  breakpoints,
  containers,
  maxWidth,
  minWidth,
  resolveActiveBreakpoint,
  useBreakpoint,
  useCurrentBreakpoint,
  useMediaQuery
} from '../dist/index.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DIST_HOOKS_DIR = path.resolve(__dirname, '../dist/hooks')

describe('@pact-design/react Breakpoint & Media Query Hooks', () => {
  it('derives canonical breakpoint and container helpers from @pact-design/tokens layout JSON', () => {
    assert.equal(breakpoints.sm, '640px')
    assert.equal(breakpoints.md, '768px')
    assert.equal(breakpoints.lg, '1024px')
    assert.equal(breakpoints.xl, '1280px')
    assert.equal(breakpoints['2xl'], '1536px')
    assert.equal(containers.xs, '20rem')
    assert.equal(containers['3xl'], '48rem')
    assert.equal(minWidth('lg'), '(min-width: 1024px)')
    assert.equal(maxWidth('lg'), '(max-width: 1023.98px)')
  })

  it('maps pixel widths to mobile-first breakpoint tiers via resolveActiveBreakpoint', () => {
    assert.equal(resolveActiveBreakpoint(320), 'base')
    assert.equal(resolveActiveBreakpoint(639), 'base')
    assert.equal(resolveActiveBreakpoint(640), 'sm')
    assert.equal(resolveActiveBreakpoint(768), 'md')
    assert.equal(resolveActiveBreakpoint(1024), 'lg')
    assert.equal(resolveActiveBreakpoint(1280), 'xl')
    assert.equal(resolveActiveBreakpoint(1536), '2xl')
    assert.equal(resolveActiveBreakpoint(1920), '2xl')
  })

  it('renders SSR-safe fallback snapshots via useMediaQuery, useBreakpoint, and useCurrentBreakpoint', () => {
    function Probe() {
      const matchesDefault = useMediaQuery('(min-width: 768px)')
      const matchesCustom = useMediaQuery('(min-width: 768px)', { defaultValue: true })
      const isLg = useBreakpoint('lg')
      const isMdDefaultTrue = useBreakpoint('md', { defaultValue: true })
      const tier = useCurrentBreakpoint()
      const tierCustom = useCurrentBreakpoint({ defaultValue: 'lg' })

      return React.createElement(
        'div',
        null,
        `${matchesDefault}|${matchesCustom}|${isLg}|${isMdDefaultTrue}|${tier}|${tierCustom}`
      )
    }

    const html = renderToStaticMarkup(React.createElement(Probe))
    assert.equal(html, '<div>false|true|false|true|base|lg</div>')
  })

  it('prepends "use client" directive to compiled hook files for RSC compatibility', () => {
    for (const fileName of ['index.js', 'breakpoints.js', 'useMediaQuery.js', 'useBreakpoint.js']) {
      const content = fs.readFileSync(path.join(DIST_HOOKS_DIR, fileName), 'utf-8')
      assert.ok(
        content.startsWith('\'use client\'\n'),
        `Expected dist/hooks/${fileName} to start with 'use client'`
      )
    }
  })
})
