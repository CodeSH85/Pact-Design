import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { colorValueToCss } from '../utils/color.js'
import { evaluateContrast } from '../utils/contrast.js'
import { flattenTokenFiles, resolveTokenValue } from '../utils/token.js'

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

function resolveColorCss(tokenId, flatTokens) {
  const token = flatTokens.get(tokenId)
  assert.ok(token, `Missing token "${tokenId}"`)
  return colorValueToCss(resolveTokenValue(token.node.$value, flatTokens, [tokenId]))
}

const SEMANTIC_ROLES = [
  'primary',
  'secondary',
  'success',
  'danger',
  'warning',
  'info',
  'neutral'
]

const BG_TOKENS = [
  'pd.system.color.bg.$root',
  'pd.system.color.bg.subtle.$root',
  'pd.system.color.bg.subtle.hover',
  'pd.system.color.bg.subtle.active',
  'pd.system.color.bg.subtle.selected',
  'pd.system.color.bg.subtle.selected-hover',
  'pd.system.color.bg.muted.$root',
  'pd.system.color.bg.muted.hover',
  'pd.system.color.bg.muted.active',
  'pd.system.color.bg.muted.selected',
  'pd.system.color.bg.muted.selected-hover'
]

const files = loadTokenJsonFiles()
const lightTokens = flattenTokenFiles(files, 'light').tokens
const darkTokens = flattenTokenFiles(files, 'dark').tokens

describe('Global Color Scale Midpoint (600) Contrast Audit (DTCG JSON)', () => {
  const globalColor = files['global/color.json'].pd.global.color
  const palettes = Object.entries(globalColor).filter(
    ([, group]) => group && typeof group === 'object' && '600' in group
  )

  for (const [paletteName] of palettes) {
    const tokenId = `pd.global.color.${paletteName}.600`
    it(`${tokenId} passes APCA |Lc| >= 60 and WCAG >= 4.5:1 against #ffffff`, () => {
      const cssColor = resolveColorCss(tokenId, lightTokens)
      const res = evaluateContrast(cssColor, '#ffffff', 4.5, 60)
      assert.ok(
        res.passesTarget && res.passesWcag,
        `${tokenId} (${cssColor}) failed on #ffffff: APCA Lc=${res.lc} (min |60|), WCAG=${res.ratio}:1 (min 4.5:1)`
      )
    })
  }
})

describe('System Semantic Color Contrast Audit (Light & Dark DTCG JSON)', () => {
  const themes = [
    ['light', lightTokens],
    ['dark', darkTokens]
  ]

  for (const [themeName, tokenMap] of themes) {
    describe(`Theme: ${themeName}`, () => {
      it('maintains readable neutral foreground hierarchy across all neutral backgrounds', () => {
        const fgRules = [
          { fgId: 'pd.system.color.fg.$root', minLc: 75, minRatio: 7.0 },
          { fgId: 'pd.system.color.fg.muted', minLc: 60, minRatio: 4.5 },
          { fgId: 'pd.system.color.fg.subtle', minLc: 45, minRatio: 3.0 }
        ]

        for (const bgId of BG_TOKENS) {
          const bgColor = resolveColorCss(bgId, tokenMap)
          for (const { fgId, minLc, minRatio } of fgRules) {
            const fgColor = resolveColorCss(fgId, tokenMap)
            const res = evaluateContrast(fgColor, bgColor, minRatio, minLc)
            assert.ok(
              res.passesTarget && res.passesWcag,
              `[${themeName}] ${fgId} (${fgColor}) on ${bgId} (${bgColor}) failed: APCA |Lc|=${res.absLc} (min ${minLc}), WCAG=${res.ratio}:1 (min ${minRatio}:1)`
            )
          }
        }
      })

      it('maintains high contrast for fg.<role>.on-solid on all solid semantic states ($root, hover, active)', () => {
        for (const role of SEMANTIC_ROLES) {
          const onSolidId = `pd.system.color.fg.${role}.on-solid`
          const onSolidColor = resolveColorCss(onSolidId, tokenMap)
          const bgIds = [
            `pd.system.color.bg.${role}.solid.$root`,
            `pd.system.color.bg.${role}.solid.hover`,
            `pd.system.color.bg.${role}.solid.active`
          ]

          for (const bgId of bgIds) {
            const bgColor = resolveColorCss(bgId, tokenMap)
            const res = evaluateContrast(onSolidColor, bgColor, 4.5, 60)
            assert.ok(
              res.passesTarget && res.passesWcag,
              `[${themeName}] ${onSolidId} (${onSolidColor}) on ${bgId} (${bgColor}) failed: APCA |Lc|=${res.absLc} (min 60), WCAG=${res.ratio}:1 (min 4.5:1)`
            )
          }
        }
      })

      it('maintains non-text contrast for Switch checked track (bg.primary.solid.hover) on bg.subtle', () => {
        const subtleBg = resolveColorCss('pd.system.color.bg.subtle.$root', tokenMap)
        const switchChecked = resolveColorCss('pd.system.color.bg.primary.solid.hover', tokenMap)
        const res = evaluateContrast(switchChecked, subtleBg, 3.0, 0)
        assert.ok(
          res.passesWcag,
          `[${themeName}] pd.system.color.bg.primary.solid.hover (${switchChecked}) on pd.system.color.bg.subtle.$root (${subtleBg}) failed: WCAG=${res.ratio}:1 (min 3.0:1)`
        )
      })

      it('maintains high contrast on subtle semantic containers (fg.<role>.strong on bg.<role>.subtle.* & bg.muted)', () => {
        const mutedBg = resolveColorCss('pd.system.color.bg.muted.$root', tokenMap)

        for (const role of SEMANTIC_ROLES) {
          const fgStrongId = `pd.system.color.fg.${role}.strong`
          const fgStrongColor = resolveColorCss(fgStrongId, tokenMap)
          const subtleBgIds = [
            `pd.system.color.bg.${role}.subtle.$root`,
            `pd.system.color.bg.${role}.subtle.hover`,
            `pd.system.color.bg.${role}.subtle.active`
          ]

          for (const subtleBgId of subtleBgIds) {
            const subtleBgColor = resolveColorCss(subtleBgId, tokenMap)
            const onSubtleRes = evaluateContrast(fgStrongColor, subtleBgColor, 4.5, 60)
            assert.ok(
              onSubtleRes.passesTarget && onSubtleRes.passesWcag,
              `[${themeName}] ${fgStrongId} (${fgStrongColor}) on ${subtleBgId} (${subtleBgColor}) failed: APCA |Lc|=${onSubtleRes.absLc} (min 60), WCAG=${onSubtleRes.ratio}:1 (min 4.5:1)`
            )
          }

          const onMutedRes = evaluateContrast(fgStrongColor, mutedBg, 4.5, 60)
          assert.ok(
            onMutedRes.passesTarget && onMutedRes.passesWcag,
            `[${themeName}] ${fgStrongId} (${fgStrongColor}) on pd.system.color.bg.muted.$root (${mutedBg}) failed: APCA |Lc|=${onMutedRes.absLc} (min 60), WCAG=${onMutedRes.ratio}:1 (min 4.5:1)`
          )
        }
      })

      it('maintains readable contrast for semantic foregrounds on neutral backgrounds', () => {
        const subtleBg = resolveColorCss('pd.system.color.bg.subtle.$root', tokenMap)
        const mutedHoverBg = resolveColorCss('pd.system.color.bg.muted.hover', tokenMap)

        for (const role of SEMANTIC_ROLES) {
          const fgIds = [
            `pd.system.color.fg.${role}.$root`,
            `pd.system.color.fg.${role}.strong`,
            `pd.system.color.fg.${role}.stronger`
          ]

          for (const fgId of fgIds) {
            const fgColor = resolveColorCss(fgId, tokenMap)

            const onSubtle = evaluateContrast(fgColor, subtleBg, 4.5, 60)
            assert.ok(
              onSubtle.passesTarget && onSubtle.passesWcag,
              `[${themeName}] ${fgId} (${fgColor}) on pd.system.color.bg.subtle.$root (${subtleBg}) failed: APCA |Lc|=${onSubtle.absLc} (min 60), WCAG=${onSubtle.ratio}:1 (min 4.5:1)`
            )

            const onMutedHover = evaluateContrast(fgColor, mutedHoverBg, 4.5, 45)
            assert.ok(
              onMutedHover.passesTarget && onMutedHover.passesWcag,
              `[${themeName}] ${fgId} (${fgColor}) on pd.system.color.bg.muted.hover (${mutedHoverBg}) failed: APCA |Lc|=${onMutedHover.absLc} (min 45), WCAG=${onMutedHover.ratio}:1 (min 4.5:1)`
            )
          }
        }
      })

      it('maintains non-text contrast for strong borders, semantic strong borders, and focus rings on bg.muted', () => {
        const mutedBg = resolveColorCss('pd.system.color.bg.muted.$root', tokenMap)
        const neutralStrong = resolveColorCss('pd.system.color.border.strong', tokenMap)
        const neutralRes = evaluateContrast(neutralStrong, mutedBg, 3.0, 45)
        assert.ok(
          neutralRes.passesTarget && neutralRes.passesWcag,
          `[${themeName}] pd.system.color.border.strong (${neutralStrong}) on pd.system.color.bg.muted.$root (${mutedBg}) failed: APCA |Lc|=${neutralRes.absLc} (min 45), WCAG=${neutralRes.ratio}:1 (min 3.0:1)`
        )

        const semanticBorderIds = [
          'pd.system.color.border.focus.$root',
          'pd.system.color.border.focus.danger',
          ...SEMANTIC_ROLES.map((role) => `pd.system.color.border.${role}.strong`)
        ]

        for (const borderId of semanticBorderIds) {
          const borderColor = resolveColorCss(borderId, tokenMap)
          const res = evaluateContrast(borderColor, mutedBg, 3.0, 45)
          assert.ok(
            res.passesTarget && res.passesWcag,
            `[${themeName}] ${borderId} (${borderColor}) on pd.system.color.bg.muted.$root (${mutedBg}) failed: APCA |Lc|=${res.absLc} (min 45), WCAG=${res.ratio}:1 (min 3.0:1)`
          )
        }
      })
    })
  }
})
