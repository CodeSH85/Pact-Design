export type AuditRule =
  | 'global-midpoint'
  | 'neutral-fg'
  | 'solid-contrast'
  | 'switch-track'
  | 'subtle-contrast'
  | 'semantic-fg'
  | 'semantic-icon'
  | 'control-boundary'
  | 'switch-thumb'
  | 'strong-border'
  | 'hue-separation'
  | 'warning-ink'

export interface ColorAuditIssue {
  rule: AuditRule
  theme: 'light' | 'dark'
  message: string
}

export interface ColorAuditOptions {
  includeGlobalMidpoint?: boolean
  includeHueSeparation?: boolean
}

export interface ColorAuditResult {
  ok: boolean
  issues: ColorAuditIssue[]
}

export declare const SEMANTIC_ROLES: readonly string[]
export declare const NEUTRAL_BG_TOKENS: readonly string[]
export declare function auditColorTokens(
  files: Record<string, Record<string, unknown>>,
  options?: ColorAuditOptions
): ColorAuditResult
