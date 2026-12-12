import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  breakpointOrder,
  breakpoints,
  clampPage,
  containerMinWidth,
  containers,
  formatBadgeContent,
  formatBadgeOffsetValue,
  getPaginationRange,
  maxWidth,
  minWidth,
  resolveBadgePlacement,
  resolveClearable
} from '../dist/utils/index.js'

describe('@pact-design/core utils', () => {
  it('inlines canonical breakpoints and container queries from tokens', () => {
    assert.deepEqual(breakpointOrder, ['sm', 'md', 'lg', 'xl', '2xl'])
    assert.equal(breakpoints.lg, '1024px')
    assert.equal(minWidth('lg'), '(min-width: 1024px)')
    assert.equal(maxWidth('lg'), '(max-width: 1023.98px)')
    assert.ok(containers.sm)
    assert.equal(containerMinWidth('sm'), `(min-width: ${containers.sm})`)
  })

  it('normalizes badge placement, offset values, and numeric truncation', () => {
    assert.equal(resolveBadgePlacement('top-right'), 'top-end')
    assert.equal(resolveBadgePlacement('bottom-left'), 'bottom-start')
    assert.equal(formatBadgeOffsetValue(4), '4px')
    assert.equal(formatBadgeOffsetValue('0.5rem'), '0.5rem')
    assert.equal(formatBadgeContent(120, 99), '99+')
    assert.equal(formatBadgeContent(42, 99), 42)
    assert.equal(formatBadgeContent(Number.NaN, 99), null)
  })

  it('computes clamped pagination pages and deterministic ellipsis ranges', () => {
    assert.equal(clampPage(0, 10), 1)
    assert.equal(clampPage(15, 10), 10)
    assert.equal(clampPage(Number.NaN, 10), 1)

    const range = getPaginationRange({ page: 5, total: 10, siblingCount: 1, boundaryCount: 1 })
    assert.deepEqual(range, [
      { type: 'page', value: 1 },
      { type: 'ellipsis', key: 'start-ellipsis' },
      { type: 'page', value: 4 },
      { type: 'page', value: 5 },
      { type: 'page', value: 6 },
      { type: 'ellipsis', key: 'end-ellipsis' },
      { type: 'page', value: 10 }
    ])
  })

  it('resolves clearable options cleanly', () => {
    assert.deepEqual(resolveClearable(undefined, false), { enabled: false, label: 'Clear' })
    assert.deepEqual(resolveClearable(undefined, true), { enabled: true, label: 'Clear' })
    assert.deepEqual(resolveClearable({ label: 'Reset' }, false), {
      enabled: true,
      icon: undefined,
      label: 'Reset',
      onClear: undefined
    })
  })
})
