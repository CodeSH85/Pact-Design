import type { ColorAuditIssue } from '@pact-design/tokens/utils/audit.js'

export type SemanticColorRole =
  | 'primary'
  | 'secondary'
  | 'info'
  | 'success'
  | 'warning'
  | 'danger'
  | 'neutral'

export type BuiltinColorScale =
  | 'gray'
  | 'coolGray'
  | 'warmGray'
  | 'cyan'
  | 'blue'
  | 'indigo'
  | 'purple'
  | 'magenta'
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'mint'

export type ChromaticStepKey =
  | '100'
  | '200'
  | '300'
  | '400'
  | '500'
  | '600'
  | '700'
  | '800'
  | '900'
  | '1000'
  | '1100'
  | '1200'
  | '1300'

export type NeutralStepKey = '50' | ChromaticStepKey

export type SolidMode = 'auto' | 'standard' | 'bright'

export type ThemeAuditMode = 'error' | 'warn' | 'off'

export interface CustomChromaticScale {
  steps: Record<ChromaticStepKey, string>
  contrast?: string
  solidMode?: SolidMode
}

export interface CustomNeutralScale {
  steps: Record<NeutralStepKey, string>
  /** Optional surface-0 color for light floating/field backgrounds (defaults to pure white). */
  surface0?: string
  contrast?: string
}

export interface TintedNeutralScale {
  /** OKLCH hue angle (0–360) used to tint the canonical Pact Design neutral lightness ramp. */
  tintHue: number
  /** Multiplier applied to the default subtle chroma ramp (default 1). */
  chromaScale?: number
}

export type RoleColorInput =
  | BuiltinColorScale
  | CustomChromaticScale
  | CustomNeutralScale
  | TintedNeutralScale

export type TokenTree = Record<string, unknown>

export interface ThemeOverrides {
  global?: TokenTree
  system?: TokenTree
  light?: TokenTree
  dark?: TokenTree
  component?: TokenTree
}

export interface PactThemeConfig {
  name?: string
  colors?: Partial<Record<SemanticColorRole, RoleColorInput>>
  overrides?: ThemeOverrides
  audit?: ThemeAuditMode
  /** Optional CSS scope selector (e.g. `[data-brand="ocean"]`) for multi-theme bundles. */
  scope?: string
  /** Wrap emitted token CSS in `@layer pact.tokens` (default false). */
  layered?: boolean
}

export interface CompiledThemeResult {
  /** Complete ready-to-import theme CSS (global custom scales + system + light + dark). */
  css: string
  globalCss: string
  systemCss: string
  lightCss: string
  darkCss: string
  audit: {
    ok: boolean
    issues: ColorAuditIssue[]
  }
}
