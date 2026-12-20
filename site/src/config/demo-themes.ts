import type { PactThemeConfig } from '@pact-design/styles/theme'

export type DemoBrandId = 'default' | 'ocean' | 'forest' | 'amber' | 'amethyst' | 'rose'

export interface DemoThemePreset {
  id: DemoBrandId
  label: string
  description: string
  /** Representative swatches `[primary, secondary, surface]` for the preset card. */
  swatches: readonly [string, string, string]
  /** Null for the default Pact Design theme; build-time config for pre-compiled themes. */
  config: PactThemeConfig | null
}

export const DEMO_THEMES: ReadonlyArray<DemoThemePreset> = [
  {
    id: 'default',
    label: 'Default',
    description: 'Indigo · Cyan · Neutral',
    swatches: ['var(--pd-global-color-indigo-600)', 'var(--pd-global-color-cyan-700)', 'var(--pd-global-color-gray-500)'],
    config: null
  },
  {
    id: 'ocean',
    label: 'Ocean',
    description: 'Blue · Purple · Ocean',
    swatches: ['var(--pd-global-color-blue-600)', 'var(--pd-global-color-purple-600)', 'oklch(0.58 0.038 250)'],
    config: {
      name: 'ocean',
      scope: '[data-brand="ocean"]',
      colors: {
        primary: 'blue',
        secondary: 'purple',
        neutral: { tintHue: 250 }
      }
    }
  },
  {
    id: 'forest',
    label: 'Forest',
    description: 'Cyan · Purple · Sage',
    swatches: ['var(--pd-global-color-cyan-600)', 'var(--pd-global-color-purple-600)', 'oklch(0.58 0.034 155)'],
    config: {
      name: 'forest',
      scope: '[data-brand="forest"]',
      colors: {
        primary: 'cyan',
        secondary: 'purple',
        neutral: { tintHue: 155 }
      }
    }
  },
  {
    id: 'amber',
    label: 'Amber',
    description: 'Yellow · Purple · Stone',
    swatches: ['var(--pd-global-color-yellow-400)', 'var(--pd-global-color-purple-600)', 'var(--pd-global-color-warm-gray-500)'],
    config: {
      name: 'amber',
      scope: '[data-brand="amber"]',
      colors: {
        primary: 'yellow',
        secondary: 'purple',
        neutral: 'warmGray'
      },
      audit: 'warn'
    }
  },
  {
    id: 'amethyst',
    label: 'Amethyst',
    description: 'Purple · Cyan · Amethyst',
    swatches: ['var(--pd-global-color-purple-600)', 'var(--pd-global-color-cyan-700)', 'oklch(0.58 0.036 295)'],
    config: {
      name: 'amethyst',
      scope: '[data-brand="amethyst"]',
      colors: {
        primary: 'purple',
        secondary: 'cyan',
        neutral: { tintHue: 295 }
      }
    }
  },
  {
    id: 'rose',
    label: 'Rose',
    description: 'Magenta · Cyan · Rose',
    swatches: ['var(--pd-global-color-magenta-600)', 'var(--pd-global-color-cyan-700)', 'oklch(0.58 0.034 15)'],
    config: {
      name: 'rose',
      scope: '[data-brand="rose"]',
      colors: {
        primary: 'magenta',
        secondary: 'cyan',
        neutral: { tintHue: 15 }
      }
    }
  }
]

export const PRECOMPILED_DEMO_THEMES: ReadonlyArray<PactThemeConfig> = DEMO_THEMES
  .map((preset) => preset.config)
  .filter((cfg): cfg is PactThemeConfig => cfg !== null)
