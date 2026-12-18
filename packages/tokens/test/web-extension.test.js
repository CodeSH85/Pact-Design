import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildPreviewCss, flattenTokenFiles, formatTokenValue, letterSpacingToEm, resolveTokenValue } from '../utils/token.js'

const rem = (value) => ({ unit: 'rem', value })

const files = {
  'global/typography.json': {
    pd: {
      global: {
        font: {
          size: { 20: { $value: rem(1.25), $type: 'dimension' } },
          ls: { tight: { $value: rem(-0.01), $type: 'dimension' } }
        }
      }
    }
  },
  'system/typography.json': {
    pd: {
      system: {
        font: {
          $extensions: { 'org.pact.web': { letterSpacingUnit: 'em' } },
          heading: {
            $value: {
              fontFamily: 'Inter',
              fontSize: '{pd.global.font.size.20}',
              fontWeight: 600,
              lineHeight: 1.2,
              letterSpacing: '{pd.global.font.ls.tight}'
            },
            $type: 'typography'
          },
          raw: {
            $value: {
              fontFamily: 'Inter',
              fontSize: '{pd.global.font.size.20}',
              fontWeight: 400,
              lineHeight: 1.5,
              letterSpacing: '{pd.global.font.ls.tight}'
            },
            $type: 'typography',
            $extensions: { 'org.pact.web': { letterSpacingUnit: null } }
          }
        }
      }
    }
  }
}

describe('org.pact.web letterSpacingUnit', () => {
  it('converts a resolved letter-spacing into em of the font size', () => {
    assert.equal(letterSpacingToEm(rem(-0.01), rem(1.25)), '-0.008em')
    assert.equal(letterSpacingToEm({ unit: 'px', value: 0.32 }, rem(0.75)), '0.0267em')
    assert.equal(letterSpacingToEm(rem(0), rem(1)), '0em')
    assert.throws(() => letterSpacingToEm(rem(0.1), rem(0)), /non-zero/)
  })

  it('inherits the hint from groups and lets a token override it', () => {
    const { tokens } = flattenTokenFiles(files, null)
    assert.equal(tokens.get('pd.system.font.heading').web?.letterSpacingUnit, 'em')
    assert.equal(tokens.get('pd.system.font.raw').web?.letterSpacingUnit, null)
    assert.equal(tokens.get('pd.global.font.ls.tight').web, undefined)
  })

  it('emits em in preview CSS only where the hint applies', () => {
    const { tokens } = flattenTokenFiles(files, null)
    const { css, errors } = buildPreviewCss(tokens)
    assert.deepEqual(errors, [])
    assert.match(css, /--pd-system-font-heading-letter-spacing: -0\.008em;/)
    assert.match(css, /--pd-system-font-raw-letter-spacing: var\(--pd-global-font-ls-tight\);/)
  })

  it('formats typography letter-spacing in em when formatTokenValue receives the web hint', () => {
    const { tokens } = flattenTokenFiles(files, null)
    const heading = tokens.get('pd.system.font.heading')
    const raw = tokens.get('pd.system.font.raw')
    const headingVal = resolveTokenValue(heading.node.$value, tokens, [heading.id])
    const rawVal = resolveTokenValue(raw.node.$value, tokens, [raw.id])

    assert.match(formatTokenValue('typography', headingVal, heading.web), /ls -0\.008em$/)
    assert.match(formatTokenValue('typography', rawVal, raw.web), /ls -0\.01rem$/)
  })
})
