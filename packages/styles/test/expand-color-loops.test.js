import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { expandColorLoops } from '../scripts/expand-color-loops.ts'

describe('expandColorLoops', () => {
  it('repeats the body once per color, in order, replacing every __color__', () => {
    const source = [
      '.x {',
      '  @pd-each-color info, danger {',
      '    &:where([data-color="__color__"]) { color: var(--fg-__color__); }',
      '  }',
      '}'
    ].join('\n')
    const out = expandColorLoops(source)
    assert.doesNotMatch(out, /@pd-each-color|__color__/)
    assert.ok(out.indexOf('data-color="info"') < out.indexOf('data-color="danger"'))
    assert.match(out, /var\(--fg-info\)/)
    assert.match(out, /var\(--fg-danger\)/)
  })

  it('leaves CSS without the at-rule untouched', () => {
    const source = '.x { color: red; }\n/* { unbalanced in comment */\n'
    assert.equal(expandColorLoops(source), source)
  })

  it('expands several loops in one file and ignores braces in comments', () => {
    const source = '@pd-each-color a { /* } */ .__color__ {} }\n@pd-each-color b, c { .__color__ {} }'
    const out = expandColorLoops(source)
    assert.match(out, /\.a \{\}/)
    assert.match(out, /\.b \{\}[\s\S]*\.c \{\}/)
  })

  it('rejects bodies without __color__, bad color names, nesting and unbalanced braces', () => {
    assert.throws(() => expandColorLoops('@pd-each-color a { .x {} }'), /never uses __color__/)
    assert.throws(() => expandColorLoops('@pd-each-color A! { .__color__ {} }'), /invalid color list/)
    assert.throws(
      () => expandColorLoops('@pd-each-color a { @pd-each-color b { .__color__ {} } }'),
      /nested/
    )
    assert.throws(() => expandColorLoops('@pd-each-color a { .__color__ {'), /Unbalanced/)
  })
})
