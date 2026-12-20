import { DEMO_THEMES, type DemoBrandId } from '../config/demo-themes'

export { DEMO_THEMES, type DemoBrandId, type DemoThemePreset } from '../config/demo-themes'

export const DEFAULT_DEMO_BRAND: DemoBrandId = 'default'

export const EXPOSED_THEME_VARS: ReadonlyArray<{
  cssVar: string
  label: string
}> = [
  { cssVar: '--pd-system-color-bg-primary-solid', label: 'bg.primary.solid' },
  { cssVar: '--pd-system-color-fg-primary-on-solid', label: 'fg.primary.on-solid' },
  { cssVar: '--pd-system-color-bg-secondary-solid', label: 'bg.secondary.solid' },
  { cssVar: '--pd-system-color-bg-base', label: 'bg.base' },
  { cssVar: '--pd-system-color-bg-layer-1', label: 'bg.layer-1' },
  { cssVar: '--pd-system-color-bg-layer-2', label: 'bg.layer-2' }
]

export function applySiteBrand(brand: DemoBrandId): void {
  if (typeof document === 'undefined') return
  if (brand === DEFAULT_DEMO_BRAND) {
    document.documentElement.removeAttribute('data-brand')
  } else {
    document.documentElement.setAttribute('data-brand', brand)
  }
}

/**
 * Formats a clean standalone `pact.theme.json` for `pact-theme build --config pact.theme.json`.
 */
export function buildThemeConfigJson(brand: DemoBrandId): string {
  const preset = DEMO_THEMES.find((t) => t.id === brand)
  if (!preset?.config) {
    return JSON.stringify({ name: 'default' }, null, 2)
  }
  const { scope: _scope, ...standalone } = preset.config
  return JSON.stringify(standalone, null, 2)
}
