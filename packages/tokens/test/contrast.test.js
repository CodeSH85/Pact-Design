import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { globalColor } from '../src/global/color.ts'
import { colorValueToCss } from '../utils/color.js'
import { evaluateContrast } from '../utils/contrast.js'
import { flattenTokenFiles, resolveTokenValue } from '../utils/token.js'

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

const SURFACE_TOKENS = [
  'pd.system.color.surface.base',
  'pd.system.color.surface.layer-1.$root',
  'pd.system.color.surface.layer-1.hover',
  'pd.system.color.surface.layer-1.active',
  'pd.system.color.surface.layer-1.selected.$root',
  'pd.system.color.surface.layer-1.selected.hover',
  'pd.system.color.surface.layer-2.$root',
  'pd.system.color.surface.layer-2.hover',
  'pd.system.color.surface.layer-2.active',
  'pd.system.color.surface.layer-2.selected.$root',
  'pd.system.color.surface.layer-2.selected.hover',
  'pd.system.color.surface.elevated',
  'pd.system.color.surface.hover',
  'pd.system.color.surface.active',
  'pd.system.color.surface.selected.$root',
  'pd.system.color.surface.selected.hover'
]

const files = loadEmittedJsonFiles()
const lightTokens = flattenTokenFiles(files, 'light').tokens
const darkTokens = flattenTokenFiles(files, 'dark').tokens

describe('Global Color Scale Midpoint (600) Contrast Audit (DTCG JSON)', () => {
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
      it('maintains readable text hierarchy across all surface and interactive backgrounds', () => {
        const textRules = [
          { textId: 'pd.system.color.fg.$root', minLc: 75, minRatio: 7.0 },
          { textId: 'pd.system.color.fg.muted', minLc: 60, minRatio: 4.5 },
          { textId: 'pd.system.color.fg.subtle', minLc: 45, minRatio: 3.0 }
        ]

        for (const bgId of SURFACE_TOKENS) {
          const bgColor = resolveColorCss(bgId, tokenMap)
          for (const { textId, minLc, minRatio } of textRules) {
            const txtColor = resolveColorCss(textId, tokenMap)
            const res = evaluateContrast(txtColor, bgColor, minRatio, minLc)
            assert.ok(
              res.passesTarget && res.passesWcag,
              `[${themeName}] ${textId} (${txtColor}) on ${bgId} (${bgColor}) failed: APCA |Lc|=${res.absLc} (min ${minLc}), WCAG=${res.ratio}:1 (min ${minRatio}:1)`
            )
          }
        }
      })

      it('maintains high contrast on solid semantic tonal variants ($root, strong, stronger)', () => {
        for (const role of SEMANTIC_ROLES) {
          const onId = `pd.system.color.on-${role}.$root`
          const onColor = resolveColorCss(onId, tokenMap)
          const bgIds = [
            `pd.system.color.${role}.$root`,
            `pd.system.color.${role}.strong`,
            `pd.system.color.${role}.stronger`
          ]

          for (const bgId of bgIds) {
            const bgColor = resolveColorCss(bgId, tokenMap)
            const res = evaluateContrast(onColor, bgColor, 4.5, 60)
            assert.ok(
              res.passesTarget && res.passesWcag,
              `[${themeName}] ${onId} (${onColor}) on ${bgId} (${bgColor}) failed: APCA |Lc|=${res.absLc} (min 60), WCAG=${res.ratio}:1 (min 4.5:1)`
            )
          }
        }
      })

      it('maintains contrast for vivid semantic fills with on-<role> foregrounds and against layer-1', () => {
        const layer1Color = resolveColorCss('pd.system.color.surface.layer-1.$root', tokenMap)

        for (const role of SEMANTIC_ROLES) {
          const vividId = `pd.system.color.${role}.vivid`
          const onId = `pd.system.color.on-${role}.$root`
          const vividColor = resolveColorCss(vividId, tokenMap)
          const onColor = resolveColorCss(onId, tokenMap)

          const onVivid = evaluateContrast(onColor, vividColor, 4.5, 60)
          assert.ok(
            onVivid.passesTarget && onVivid.passesWcag,
            `[${themeName}] ${onId} (${onColor}) on ${vividId} (${vividColor}) failed: APCA |Lc|=${onVivid.absLc} (min 60), WCAG=${onVivid.ratio}:1 (min 4.5:1)`
          )

          const onLayer1 = evaluateContrast(vividColor, layer1Color, 3.0, 0)
          assert.ok(
            onLayer1.passesWcag,
            `[${themeName}] ${vividId} (${vividColor}) on pd.system.color.surface.layer-1.$root (${layer1Color}) failed: WCAG=${onLayer1.ratio}:1 (min 3.0:1)`
          )
        }
      })

      it('maintains high contrast on tinted semantic containers (on-<role>.subtle on subtle/muted/soft & layer-2)', () => {
        const layer2Color = resolveColorCss('pd.system.color.surface.layer-2.$root', tokenMap)

        for (const role of SEMANTIC_ROLES) {
          const onSubtleId = `pd.system.color.on-${role}.subtle`
          const onSubtleColor = resolveColorCss(onSubtleId, tokenMap)
          const subtleBgIds = [
            `pd.system.color.${role}.subtle`,
            `pd.system.color.${role}.muted`,
            `pd.system.color.${role}.soft`
          ]

          for (const subtleBgId of subtleBgIds) {
            const subtleBgColor = resolveColorCss(subtleBgId, tokenMap)
            const onSubtleRes = evaluateContrast(onSubtleColor, subtleBgColor, 4.5, 60)
            assert.ok(
              onSubtleRes.passesTarget && onSubtleRes.passesWcag,
              `[${themeName}] ${onSubtleId} (${onSubtleColor}) on ${subtleBgId} (${subtleBgColor}) failed: APCA |Lc|=${onSubtleRes.absLc} (min 60), WCAG=${onSubtleRes.ratio}:1 (min 4.5:1)`
            )
          }

          const onLayer2Res = evaluateContrast(onSubtleColor, layer2Color, 4.5, 60)
          assert.ok(
            onLayer2Res.passesTarget && onLayer2Res.passesWcag,
            `[${themeName}] ${onSubtleId} (${onSubtleColor}) on pd.system.color.surface.layer-2.$root (${layer2Color}) failed: APCA |Lc|=${onLayer2Res.absLc} (min 60), WCAG=${onLayer2Res.ratio}:1 (min 4.5:1)`
          )
        }
      })

      it('maintains readable contrast for semantic foreground text & icons on neutral surfaces', () => {
        const layer1Color = resolveColorCss('pd.system.color.surface.layer-1.$root', tokenMap)
        const layer2HoverColor = resolveColorCss('pd.system.color.surface.layer-2.hover', tokenMap)

        for (const role of SEMANTIC_ROLES) {
          const textIds = [
            `pd.system.color.${role}.text.$root`,
            `pd.system.color.${role}.text.strong`,
            `pd.system.color.${role}.text.stronger`
          ]

          for (const textId of textIds) {
            const textColor = resolveColorCss(textId, tokenMap)

            const onLayer1 = evaluateContrast(textColor, layer1Color, 4.5, 60)
            assert.ok(
              onLayer1.passesTarget && onLayer1.passesWcag,
              `[${themeName}] ${textId} (${textColor}) on pd.system.color.surface.layer-1.$root (${layer1Color}) failed: APCA |Lc|=${onLayer1.absLc} (min 60), WCAG=${onLayer1.ratio}:1 (min 4.5:1)`
            )

            const onLayer2Hover = evaluateContrast(textColor, layer2HoverColor, 4.5, 45)
            assert.ok(
              onLayer2Hover.passesTarget && onLayer2Hover.passesWcag,
              `[${themeName}] ${textId} (${textColor}) on pd.system.color.surface.layer-2.hover (${layer2HoverColor}) failed: APCA |Lc|=${onLayer2Hover.absLc} (min 45), WCAG=${onLayer2Hover.ratio}:1 (min 4.5:1)`
            )
          }
        }
      })

      it('maintains non-text contrast for strong borders, semantic strong borders, and focus rings on layer-2', () => {
        const layer2Color = resolveColorCss('pd.system.color.surface.layer-2.$root', tokenMap)
        const neutralStrong = resolveColorCss('pd.system.color.border.strong', tokenMap)
        const neutralRes = evaluateContrast(neutralStrong, layer2Color, 3.0, 45)
        assert.ok(
          neutralRes.passesTarget && neutralRes.passesWcag,
          `[${themeName}] pd.system.color.border.strong (${neutralStrong}) on pd.system.color.surface.layer-2.$root (${layer2Color}) failed: APCA |Lc|=${neutralRes.absLc} (min 45), WCAG=${neutralRes.ratio}:1 (min 3.0:1)`
        )

        const semanticBorderIds = [
          'pd.system.color.border.focus.$root',
          'pd.system.color.border.focus.danger',
          ...SEMANTIC_ROLES.map((role) => `pd.system.color.${role}.border.strong`)
        ]

        for (const borderId of semanticBorderIds) {
          const borderColor = resolveColorCss(borderId, tokenMap)
          const res = evaluateContrast(borderColor, layer2Color, 3.0, 45)
          assert.ok(
            res.passesTarget && res.passesWcag,
            `[${themeName}] ${borderId} (${borderColor}) on pd.system.color.surface.layer-2.$root (${layer2Color}) failed: APCA |Lc|=${res.absLc} (min 45), WCAG=${res.ratio}:1 (min 3.0:1)`
          )
        }
      })
    })
  }
})
