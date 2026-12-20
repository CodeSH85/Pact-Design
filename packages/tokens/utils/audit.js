/**
 * @file
 * Shared APCA / WCAG 2.1 contrast and semantic hue-separation audit for Pact Design DTCG tokens.
 * Used by both `@pact-design/tokens` test suites and `@pact-design/styles` build-time theme compilation.
 */
import { colorValueToCss } from './color.js'
import { evaluateContrast } from './contrast.js'
import { flattenTokenFiles, resolveTokenValue } from './token.js'

export const SEMANTIC_ROLES = [
  'primary',
  'secondary',
  'success',
  'danger',
  'warning',
  'info',
  'neutral'
]

export const NEUTRAL_BG_TOKENS = [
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

const CORE_SURFACES = [
  'pd.system.color.bg.base.$root',
  'pd.system.color.bg.layer-1.$root',
  'pd.system.color.bg.layer-2.$root',
  'pd.system.color.bg.floating.$root',
  'pd.system.color.bg.field.$root'
]

const MIN_HUE_DISTANCE = 30
const EXEMPT_HUE_PAIRS = new Set(['primary|info'])

function resolveColorValue(tokenId, flatTokens) {
  const token = flatTokens.get(tokenId)
  if (!token) return null
  return resolveTokenValue(token.node.$value, flatTokens, [tokenId])
}

function resolveColorCss(tokenId, flatTokens) {
  const value = resolveColorValue(tokenId, flatTokens)
  return value === null ? null : colorValueToCss(value)
}

/**
 * Audits a DTCG token file map across light and dark modes.
 * @param {Record<string, Record<string, unknown>>} files
 * @param {{ includeGlobalMidpoint?: boolean, includeHueSeparation?: boolean }} [options]
 */
export function auditColorTokens(files, options = {}) {
  const {
    includeGlobalMidpoint = true,
    includeHueSeparation = true
  } = options

  const issues = []
  const lightTokens = flattenTokenFiles(files, 'light').tokens
  const darkTokens = flattenTokenFiles(files, 'dark').tokens

  const pushIssue = (rule, theme, message) => {
    issues.push({ rule, theme, message })
  }

  if (includeGlobalMidpoint) {
    const globalColor = files['global/color.json']?.pd?.global?.color ?? {}
    for (const [paletteName, group] of Object.entries(globalColor)) {
      if (!group || typeof group !== 'object' || !('700' in group)) continue
      const tokenId = `pd.global.color.${paletteName}.700`
      const cssColor = resolveColorCss(tokenId, lightTokens)
      if (!cssColor) {
        pushIssue('global-midpoint', 'light', `Missing token "${tokenId}"`)
        continue
      }
      const res = evaluateContrast(cssColor, '#ffffff', 4.5, 60)
      if (!res.passesTarget || !res.passesWcag) {
        pushIssue(
          'global-midpoint',
          'light',
          `${tokenId} (${cssColor}) failed on #ffffff: APCA Lc=${res.lc} (min |60|), WCAG=${res.ratio}:1 (min 4.5:1)`
        )
      }
    }
  }

  for (const [themeName, tokenMap] of [['light', lightTokens], ['dark', darkTokens]]) {
    const requireCss = (rule, tokenId) => {
      const css = resolveColorCss(tokenId, tokenMap)
      if (!css) pushIssue(rule, themeName, `[${themeName}] Missing token "${tokenId}"`)
      return css
    }

    // 1. Neutral foreground hierarchy
    const fgRules = [
      { fgId: 'pd.system.color.fg.$root', minLc: 75, minRatio: 7.0 },
      { fgId: 'pd.system.color.fg.muted', minLc: 60, minRatio: 4.5 },
      { fgId: 'pd.system.color.fg.subtle', minLc: 45, minRatio: 3.0 }
    ]
    for (const bgId of NEUTRAL_BG_TOKENS) {
      const bgColor = requireCss('neutral-fg', bgId)
      if (!bgColor) continue
      for (const { fgId, minLc, minRatio } of fgRules) {
        const fgColor = requireCss('neutral-fg', fgId)
        if (!fgColor) continue
        const res = evaluateContrast(fgColor, bgColor, minRatio, minLc)
        if (!res.passesTarget || !res.passesWcag) {
          pushIssue(
            'neutral-fg',
            themeName,
            `[${themeName}] ${fgId} (${fgColor}) on ${bgId} (${bgColor}) failed: APCA |Lc|=${res.absLc} (min ${minLc}), WCAG=${res.ratio}:1 (min ${minRatio}:1)`
          )
        }
      }
    }

    // 2. Solid interactive controls
    for (const role of SEMANTIC_ROLES) {
      const onSolidId = `pd.system.color.fg.${role}.on-solid`
      const onSolidColor = requireCss('solid-contrast', onSolidId)
      if (!onSolidColor) continue
      const bgIds = [
        `pd.system.color.bg.${role}.solid.$root`,
        `pd.system.color.bg.${role}.solid.hover`,
        `pd.system.color.bg.${role}.solid.active`
      ]
      for (const bgId of bgIds) {
        const bgColor = requireCss('solid-contrast', bgId)
        if (!bgColor) continue
        const res = evaluateContrast(onSolidColor, bgColor, 4.5, 60)
        if (!res.passesTarget || !res.passesWcag) {
          pushIssue(
            'solid-contrast',
            themeName,
            `[${themeName}] ${onSolidId} (${onSolidColor}) on ${bgId} (${bgColor}) failed: APCA |Lc|=${res.absLc} (min 60), WCAG=${res.ratio}:1 (min 4.5:1)`
          )
        }
      }
    }

    // 3. Switch checked track on base surface
    {
      const baseBg = requireCss('switch-track', 'pd.system.color.bg.base.$root')
      const switchChecked = requireCss('switch-track', 'pd.system.color.bg.primary.solid.hover')
      if (baseBg && switchChecked) {
        const res = evaluateContrast(switchChecked, baseBg, 3.0, 0)
        if (!res.passesWcag) {
          pushIssue(
            'switch-track',
            themeName,
            `[${themeName}] pd.system.color.bg.primary.solid.hover (${switchChecked}) on pd.system.color.bg.base.$root (${baseBg}) failed: WCAG=${res.ratio}:1 (min 3.0:1)`
          )
        }
      }
    }

    // 4. Subtle semantic containers
    {
      const layer2Bg = requireCss('subtle-contrast', 'pd.system.color.bg.layer-2.$root')
      for (const role of SEMANTIC_ROLES) {
        const fgStrongId = `pd.system.color.fg.${role}.strong`
        const fgStrongColor = requireCss('subtle-contrast', fgStrongId)
        if (!fgStrongColor) continue
        const subtleBgIds = [
          `pd.system.color.bg.${role}.subtle.$root`,
          `pd.system.color.bg.${role}.subtle.hover`,
          `pd.system.color.bg.${role}.subtle.active`
        ]
        for (const subtleBgId of subtleBgIds) {
          const subtleBgColor = requireCss('subtle-contrast', subtleBgId)
          if (!subtleBgColor) continue
          const res = evaluateContrast(fgStrongColor, subtleBgColor, 4.5, 60)
          if (!res.passesTarget || !res.passesWcag) {
            pushIssue(
              'subtle-contrast',
              themeName,
              `[${themeName}] ${fgStrongId} (${fgStrongColor}) on ${subtleBgId} (${subtleBgColor}) failed: APCA |Lc|=${res.absLc} (min 60), WCAG=${res.ratio}:1 (min 4.5:1)`
            )
          }
        }
        if (layer2Bg) {
          const res = evaluateContrast(fgStrongColor, layer2Bg, 4.5, 60)
          if (!res.passesTarget || !res.passesWcag) {
            pushIssue(
              'subtle-contrast',
              themeName,
              `[${themeName}] ${fgStrongId} (${fgStrongColor}) on pd.system.color.bg.layer-2.$root (${layer2Bg}) failed: APCA |Lc|=${res.absLc} (min 60), WCAG=${res.ratio}:1 (min 4.5:1)`
            )
          }
        }
      }
    }

    // 5. Semantic foregrounds on neutral surfaces
    {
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
          const fgColor = requireCss('semantic-fg', fgId)
          if (!fgColor) continue
          for (const { bgId, minLc } of neutralSurfaces) {
            const bgColor = requireCss('semantic-fg', bgId)
            if (!bgColor) continue
            const res = evaluateContrast(fgColor, bgColor, 4.5, minLc)
            if (!res.passesTarget || !res.passesWcag) {
              pushIssue(
                'semantic-fg',
                themeName,
                `[${themeName}] ${fgId} (${fgColor}) on ${bgId} (${bgColor}) failed: APCA |Lc|=${res.absLc} (min ${minLc}), WCAG=${res.ratio}:1 (min 4.5:1)`
              )
            }
          }
        }
      }
    }

    // 6. Semantic icons on subtle background
    for (const role of SEMANTIC_ROLES) {
      const iconId = `pd.system.color.fg.${role}.$root`
      const subtleBgId = `pd.system.color.bg.${role}.subtle.$root`
      const iconColor = requireCss('semantic-icon', iconId)
      const subtleColor = requireCss('semantic-icon', subtleBgId)
      if (!iconColor || !subtleColor) continue
      const res = evaluateContrast(iconColor, subtleColor, 3.0, 45)
      if (!res.passesTarget || !res.passesWcag) {
        pushIssue(
          'semantic-icon',
          themeName,
          `[${themeName}] ${iconId} on ${subtleBgId} failed: APCA |Lc|=${res.absLc} (min 45), WCAG=${res.ratio}:1 (min 3.0:1)`
        )
      }
    }

    // 7. WCAG 1.4.11 resting control boundaries
    {
      const boundaryIds = [
        'pd.system.color.border.field.$root',
        'pd.system.color.border.field.hover',
        'pd.component.field.border.$root',
        'pd.component.field.border.hover',
        'pd.component.checkbox.border.$root',
        'pd.component.radio.border.$root',
        'pd.component.switch.track.border.unchecked'
      ].filter((id) => id.startsWith('pd.system.') || tokenMap.has(id))

      for (const boundaryId of boundaryIds) {
        const boundary = requireCss('control-boundary', boundaryId)
        if (!boundary) continue
        for (const surfaceId of CORE_SURFACES) {
          const surface = requireCss('control-boundary', surfaceId)
          if (!surface) continue
          const res = evaluateContrast(boundary, surface, 3.0, 45)
          if (!res.passesWcag) {
            pushIssue(
              'control-boundary',
              themeName,
              `[${themeName}] ${boundaryId} (${boundary}) on ${surfaceId} (${surface}) failed: WCAG=${res.ratio}:1 (min 3.0:1, SC 1.4.11)`
            )
          }
        }
      }

      const rest = resolveColorCss('pd.system.color.border.field.$root', tokenMap)
      const hover = resolveColorCss('pd.system.color.border.field.hover', tokenMap)
      if (rest && hover && rest === hover) {
        pushIssue('control-boundary', themeName, `[${themeName}] border.field hover must be visually distinct from rest`)
      }
    }

    // 8. Switch thumb vs track (when component tokens are present)
    {
      const pairs = [
        ['pd.component.switch.thumb.bg.$root', 'pd.component.switch.track.bg.unchecked'],
        ['pd.component.switch.thumb.bg.checked', 'pd.component.switch.track.bg.checked']
      ]
      for (const [thumbId, trackId] of pairs) {
        if (!tokenMap.has(thumbId) || !tokenMap.has(trackId)) continue
        const thumb = resolveColorCss(thumbId, tokenMap)
        const track = resolveColorCss(trackId, tokenMap)
        if (!thumb || !track) continue
        const res = evaluateContrast(thumb, track, 3.0, 45)
        if (!res.passesWcag) {
          pushIssue(
            'switch-thumb',
            themeName,
            `[${themeName}] ${thumbId} (${thumb}) on ${trackId} (${track}) failed: WCAG=${res.ratio}:1 (min 3.0:1, SC 1.4.11)`
          )
        }
      }
    }

    // 9. Strong borders and focus rings
    {
      const borderIds = [
        'pd.system.color.border.strong',
        'pd.system.color.border.focus.$root',
        'pd.system.color.border.focus.danger',
        ...SEMANTIC_ROLES.map((role) => `pd.system.color.border.${role}.strong`)
      ]
      for (const borderId of borderIds) {
        const borderColor = requireCss('strong-border', borderId)
        if (!borderColor) continue
        for (const surfaceId of CORE_SURFACES) {
          const surfaceColor = requireCss('strong-border', surfaceId)
          if (!surfaceColor) continue
          const res = evaluateContrast(borderColor, surfaceColor, 3.0, 45)
          if (!res.passesTarget || !res.passesWcag) {
            pushIssue(
              'strong-border',
              themeName,
              `[${themeName}] ${borderId} (${borderColor}) on ${surfaceId} (${surfaceColor}) failed: APCA |Lc|=${res.absLc} (min 45), WCAG=${res.ratio}:1 (min 3.0:1)`
            )
          }
        }
      }
    }

    // 10. Semantic role hue separation & warning/danger ink distinction
    if (includeHueSeparation) {
      const chromaticRoles = SEMANTIC_ROLES.filter((role) => role !== 'neutral')
      const resolvedHues = new Map()
      for (const role of chromaticRoles) {
        const tokenId = `pd.system.color.bg.${role}.solid.$root`
        const value = resolveColorValue(tokenId, tokenMap)
        if (!value || value.colorSpace !== 'oklch') {
          pushIssue('hue-separation', themeName, `[${themeName}] ${tokenId} must resolve to an OKLCH color`)
          continue
        }
        // Achromatic overrides (e.g. coolGray as secondary) have negligible chroma and do not clash by hue.
        if (Number(value.components[1]) >= 0.03) {
          resolvedHues.set(role, Number(value.components[2]))
        }
      }

      for (const [i, a] of chromaticRoles.entries()) {
        const hueA = resolvedHues.get(a)
        if (hueA === undefined) continue
        for (const b of chromaticRoles.slice(i + 1)) {
          const hueB = resolvedHues.get(b)
          if (hueB === undefined) continue
          if (EXEMPT_HUE_PAIRS.has(`${a}|${b}`) || EXEMPT_HUE_PAIRS.has(`${b}|${a}`)) continue
          const diff = Math.abs(hueA - hueB) % 360
          const distance = Math.min(diff, 360 - diff)
          if (distance < MIN_HUE_DISTANCE) {
            pushIssue(
              'hue-separation',
              themeName,
              `${themeName}: ${a} is ${distance.toFixed(1)}° from ${b} (needs >= ${MIN_HUE_DISTANCE}°)`
            )
          }
        }
      }

      const warningInk = resolveColorCss('pd.system.color.fg.warning.on-solid', tokenMap)
      const dangerInk = resolveColorCss('pd.system.color.fg.danger.on-solid', tokenMap)
      if (warningInk) {
        const inkRes = evaluateContrast(warningInk, '#ffffff', 4.5, 60)
        if (!inkRes.passesWcag) {
          pushIssue('warning-ink', themeName, `${themeName}: warning on-solid (${warningInk}) must be dark ink`)
        }
        if (dangerInk && warningInk === dangerInk) {
          pushIssue('warning-ink', themeName, `${themeName}: warning and danger solids must not share ink`)
        }
      }
    }
  }

  return {
    ok: issues.length === 0,
    issues
  }
}
