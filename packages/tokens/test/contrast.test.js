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
  'pd.system.color.bg.base.$root',
  'pd.system.color.bg.base.hover',
  'pd.system.color.bg.base.active',
  'pd.system.color.bg.base.selected',
  'pd.system.color.bg.base.selected-hover',
  'pd.system.color.bg.layer-1.$root',
  'pd.system.color.bg.layer-1.hover',
  'pd.system.color.bg.layer-1.active',
  'pd.system.color.bg.layer-1.selected',
  'pd.system.color.bg.layer-1.selected-hover',
  'pd.system.color.bg.layer-2.$root',
  'pd.system.color.bg.layer-2.hover',
  'pd.system.color.bg.layer-2.active',
  'pd.system.color.bg.layer-2.selected',
  'pd.system.color.bg.layer-2.selected-hover',
  'pd.system.color.bg.floating.$root',
  'pd.system.color.bg.floating.hover',
  'pd.system.color.bg.floating.active',
  'pd.system.color.bg.floating.selected',
  'pd.system.color.bg.floating.selected-hover',
  'pd.system.color.bg.field.$root'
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

      it('maintains non-text contrast for Switch checked track (bg.primary.solid.hover) on bg.base', () => {
        const baseBg = resolveColorCss('pd.system.color.bg.base.$root', tokenMap)
        const switchChecked = resolveColorCss('pd.system.color.bg.primary.solid.hover', tokenMap)
        const res = evaluateContrast(switchChecked, baseBg, 3.0, 0)
        assert.ok(
          res.passesWcag,
          `[${themeName}] pd.system.color.bg.primary.solid.hover (${switchChecked}) on pd.system.color.bg.base.$root (${baseBg}) failed: WCAG=${res.ratio}:1 (min 3.0:1)`
        )
      })

      it('maintains high contrast on subtle semantic containers (fg.<role>.strong on bg.<role>.subtle.* & bg.layer-2)', () => {
        const layer2Bg = resolveColorCss('pd.system.color.bg.layer-2.$root', tokenMap)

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

          const onLayer2Res = evaluateContrast(fgStrongColor, layer2Bg, 4.5, 60)
          assert.ok(
            onLayer2Res.passesTarget && onLayer2Res.passesWcag,
            `[${themeName}] ${fgStrongId} (${fgStrongColor}) on pd.system.color.bg.layer-2.$root (${layer2Bg}) failed: APCA |Lc|=${onLayer2Res.absLc} (min 60), WCAG=${onLayer2Res.ratio}:1 (min 4.5:1)`
          )
        }
      })

      it('maintains readable contrast for semantic foregrounds across all neutral surfaces', () => {
        const neutralSurfaces = [
          { bgId: 'pd.system.color.bg.base.$root', minLc: 60 },
          { bgId: 'pd.system.color.bg.layer-1.$root', minLc: 60 },
          { bgId: 'pd.system.color.bg.field.$root', minLc: 60 },
          { bgId: 'pd.system.color.bg.layer-2.$root', minLc: 45 },
          { bgId: 'pd.system.color.bg.floating.$root', minLc: 45 }
        ]

        for (const role of SEMANTIC_ROLES) {
          const fgIds = [
            `pd.system.color.fg.${role}.$root`,
            `pd.system.color.fg.${role}.strong`,
            `pd.system.color.fg.${role}.stronger`
          ]

          for (const fgId of fgIds) {
            const fgColor = resolveColorCss(fgId, tokenMap)
            for (const { bgId, minLc } of neutralSurfaces) {
              const bgColor = resolveColorCss(bgId, tokenMap)
              const res = evaluateContrast(fgColor, bgColor, 4.5, minLc)
              assert.ok(
                res.passesTarget && res.passesWcag,
                `[${themeName}] ${fgId} (${fgColor}) on ${bgId} (${bgColor}) failed: APCA |Lc|=${res.absLc} (min ${minLc}), WCAG=${res.ratio}:1 (min 4.5:1)`
              )
            }
          }
        }
      })

      it('maintains non-text contrast for semantic icons (fg.<role>.$root) on bg.<role>.subtle.$root', () => {
        for (const role of SEMANTIC_ROLES) {
          const iconId = `pd.system.color.fg.${role}.$root`
          const subtleBgId = `pd.system.color.bg.${role}.subtle.$root`
          const res = evaluateContrast(
            resolveColorCss(iconId, tokenMap),
            resolveColorCss(subtleBgId, tokenMap),
            3.0,
            45
          )
          assert.ok(
            res.passesTarget && res.passesWcag,
            `[${themeName}] ${iconId} on ${subtleBgId} failed: APCA |Lc|=${res.absLc} (min 45), WCAG=${res.ratio}:1 (min 3.0:1)`
          )
        }
      })

      it('maintains WCAG 1.4.11 non-text contrast for resting control boundaries on every surface', () => {
        // Inputs, checkboxes and radios are identified only by their border, so the resting and
        // hover boundaries must reach 3:1 against the field fill and every surface they sit on.
        // Control boundaries are gated on WCAG 2.x SC 1.4.11 alone: APCA's light-on-dark penalty
        // would forbid any dark-theme border subtler than neutral.500.
        const surfaceIds = [
          'pd.system.color.bg.base.$root',
          'pd.system.color.bg.layer-1.$root',
          'pd.system.color.bg.layer-2.$root',
          'pd.system.color.bg.floating.$root',
          'pd.system.color.bg.field.$root'
        ]
        const boundaryIds = [
          'pd.system.color.border.field.$root',
          'pd.system.color.border.field.hover',
          'pd.component.field.border.$root',
          'pd.component.field.border.hover',
          'pd.component.checkbox.border.$root',
          'pd.component.radio.border.$root',
          'pd.component.switch.track.border.unchecked'
        ]

        for (const boundaryId of boundaryIds) {
          const boundary = resolveColorCss(boundaryId, tokenMap)
          for (const surfaceId of surfaceIds) {
            const surface = resolveColorCss(surfaceId, tokenMap)
            const res = evaluateContrast(boundary, surface, 3.0, 45)
            assert.ok(
              res.passesWcag,
              `[${themeName}] ${boundaryId} (${boundary}) on ${surfaceId} (${surface}) failed: WCAG=${res.ratio}:1 (min 3.0:1, SC 1.4.11)`
            )
          }
        }

        const rest = resolveColorCss('pd.system.color.border.field.$root', tokenMap)
        const hover = resolveColorCss('pd.system.color.border.field.hover', tokenMap)
        assert.notEqual(rest, hover, `[${themeName}] border.field hover must be visually distinct from rest`)
      })

      it('keeps the switch thumb distinguishable from its track in both states', () => {
        // The thumb position conveys on/off state, so it must reach 3:1 (WCAG 2.x SC 1.4.11)
        // against the track it sits in.
        const pairs = [
          ['pd.component.switch.thumb.bg.$root', 'pd.component.switch.track.bg.unchecked'],
          ['pd.component.switch.thumb.bg.checked', 'pd.component.switch.track.bg.checked']
        ]
        for (const [thumbId, trackId] of pairs) {
          const thumb = resolveColorCss(thumbId, tokenMap)
          const track = resolveColorCss(trackId, tokenMap)
          const res = evaluateContrast(thumb, track, 3.0, 45)
          assert.ok(
            res.passesWcag,
            `[${themeName}] ${thumbId} (${thumb}) on ${trackId} (${track}) failed: WCAG=${res.ratio}:1 (min 3.0:1, SC 1.4.11)`
          )
        }
      })

      it('maintains non-text contrast for strong borders, semantic strong borders, and focus rings across neutral surfaces', () => {
        const surfaceIds = [
          'pd.system.color.bg.base.$root',
          'pd.system.color.bg.layer-1.$root',
          'pd.system.color.bg.layer-2.$root',
          'pd.system.color.bg.floating.$root',
          'pd.system.color.bg.field.$root'
        ]
        const borderIds = [
          'pd.system.color.border.strong',
          'pd.system.color.border.focus.$root',
          'pd.system.color.border.focus.danger',
          ...SEMANTIC_ROLES.map((role) => `pd.system.color.border.${role}.strong`)
        ]

        for (const borderId of borderIds) {
          const borderColor = resolveColorCss(borderId, tokenMap)
          for (const surfaceId of surfaceIds) {
            const surfaceColor = resolveColorCss(surfaceId, tokenMap)
            const res = evaluateContrast(borderColor, surfaceColor, 3.0, 45)
            assert.ok(
              res.passesTarget && res.passesWcag,
              `[${themeName}] ${borderId} (${borderColor}) on ${surfaceId} (${surfaceColor}) failed: APCA |Lc|=${res.absLc} (min 45), WCAG=${res.ratio}:1 (min 3.0:1)`
            )
          }
        }
      })
    })
  }
})

describe('Semantic Role Hue Separation (Light & Dark DTCG JSON)', () => {
  // Chromatic roles must not read as each other. Secondary once shared `blue` with info, and warning
  // (orange, 42°) sat 17° from danger (red, 25°) at the same lightness with the same white ink.
  const MIN_HUE_DISTANCE = 30
  const CHROMATIC_ROLES = SEMANTIC_ROLES.filter((role) => role !== 'neutral')
  // Info following the brand hue is common practice, and `palette.info` lets a theme move it.
  const EXEMPT_PAIRS = new Set(['primary|info'])

  function resolveHue(role, flatTokens) {
    const tokenId = `pd.system.color.bg.${role}.solid.$root`
    const token = flatTokens.get(tokenId)
    assert.ok(token, `Missing token "${tokenId}"`)
    const value = resolveTokenValue(token.node.$value, flatTokens, [tokenId])
    assert.equal(value.colorSpace, 'oklch', `${tokenId} must resolve to an OKLCH color`)
    return value.components[2]
  }

  for (const [themeName, flatTokens] of [['light', lightTokens], ['dark', darkTokens]]) {
    it(`keeps every chromatic role at least ${MIN_HUE_DISTANCE}° of hue apart in ${themeName}`, () => {
      for (const [i, a] of CHROMATIC_ROLES.entries()) {
        for (const b of CHROMATIC_ROLES.slice(i + 1)) {
          if (EXEMPT_PAIRS.has(`${a}|${b}`) || EXEMPT_PAIRS.has(`${b}|${a}`)) continue
          const diff = Math.abs(resolveHue(a, flatTokens) - resolveHue(b, flatTokens)) % 360
          const distance = Math.min(diff, 360 - diff)
          assert.ok(
            distance >= MIN_HUE_DISTANCE,
            `${themeName}: ${a} is ${distance.toFixed(1)}° from ${b} (needs ≥ ${MIN_HUE_DISTANCE}°)`
          )
        }
      }
    })
  }

  it('gives warning solids dark ink, so warning differs from danger in lightness as well as hue', () => {
    for (const [themeName, flatTokens] of [['light', lightTokens], ['dark', darkTokens]]) {
      const ink = resolveColorCss('pd.system.color.fg.warning.on-solid', flatTokens)
      const inkRes = evaluateContrast(ink, '#ffffff', 4.5, 60)
      assert.ok(inkRes.passesWcag, `${themeName}: warning on-solid (${ink}) must be dark ink`)
      assert.notEqual(
        ink,
        resolveColorCss('pd.system.color.fg.danger.on-solid', flatTokens),
        `${themeName}: warning and danger solids must not share ink`
      )
    }
  })
})
