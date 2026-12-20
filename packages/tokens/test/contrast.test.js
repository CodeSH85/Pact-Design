import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { auditColorTokens } from '../utils/audit.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT_DIR = path.resolve(__dirname, '..')
const SRC_DIR = path.join(ROOT_DIR, 'src')

function loadTokenJsonFiles() {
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

  walk(SRC_DIR)
  return files
}

const files = loadTokenJsonFiles()
const audit = auditColorTokens(files)

function issuesFor(rule, theme) {
  return audit.issues.filter((i) => i.rule === rule && (theme === undefined || i.theme === theme))
}

describe('Global Color Scale Midpoint (700) Contrast Audit (DTCG JSON)', () => {
  it('passes APCA |Lc| >= 60 and WCAG >= 4.5:1 against #ffffff for every global scale', () => {
    assert.deepEqual(issuesFor('global-midpoint'), [])
  })
})

describe('System Semantic Color Contrast Audit (Light & Dark DTCG JSON)', () => {
  for (const themeName of ['light', 'dark']) {
    describe(`Theme: ${themeName}`, () => {
      it('maintains readable neutral foreground hierarchy across all neutral backgrounds', () => {
        assert.deepEqual(issuesFor('neutral-fg', themeName), [])
      })

      it('maintains high contrast for fg.<role>.on-solid on all solid semantic states ($root, hover, active)', () => {
        assert.deepEqual(issuesFor('solid-contrast', themeName), [])
      })

      it('maintains non-text contrast for Switch checked track (bg.primary.solid.hover) on bg.base', () => {
        assert.deepEqual(issuesFor('switch-track', themeName), [])
      })

      it('maintains high contrast on subtle semantic containers (fg.<role>.strong on bg.<role>.subtle.* & bg.layer-2)', () => {
        assert.deepEqual(issuesFor('subtle-contrast', themeName), [])
      })

      it('maintains readable contrast for semantic foregrounds across all neutral surfaces', () => {
        assert.deepEqual(issuesFor('semantic-fg', themeName), [])
      })

      it('maintains non-text contrast for semantic icons (fg.<role>.$root) on bg.<role>.subtle.$root', () => {
        assert.deepEqual(issuesFor('semantic-icon', themeName), [])
      })

      it('maintains WCAG 1.4.11 non-text contrast for resting control boundaries on every surface', () => {
        assert.deepEqual(issuesFor('control-boundary', themeName), [])
      })

      it('keeps the switch thumb distinguishable from its track in both states', () => {
        assert.deepEqual(issuesFor('switch-thumb', themeName), [])
      })

      it('maintains non-text contrast for strong borders, semantic strong borders, and focus rings across neutral surfaces', () => {
        assert.deepEqual(issuesFor('strong-border', themeName), [])
      })
    })
  }
})

describe('Semantic Role Hue Separation (Light & Dark DTCG JSON)', () => {
  for (const themeName of ['light', 'dark']) {
    it(`keeps every chromatic role at least 30° of hue apart in ${themeName}`, () => {
      assert.deepEqual(issuesFor('hue-separation', themeName), [])
    })
  }

  it('gives warning solids dark ink, so warning differs from danger in lightness as well as hue', () => {
    assert.deepEqual(issuesFor('warning-ink'), [])
  })
})
