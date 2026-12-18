import type { ThemeMode } from './theme.js'

export interface CompositePropMeta {
  type: string
  css: string
  hint: string
}

export interface TokenNodeLike {
  $value: any
  $type?: string
  $description?: string
  $extensions?: Record<string, unknown>
  [key: string]: unknown
}

export interface FlatToken {
  id: string
  path: string[]
  file: string
  node: TokenNodeLike
  type?: string
  /** Inherited `org.pact.web` output hints. */
  web?: WebExtension
}

export interface WebExtension {
  letterSpacingUnit?: 'em'
  [key: string]: unknown
}

export interface TokenIssue {
  id: string
  file: string
  message: string
}

export interface ResolvedTokenResult {
  value?: any
  error?: string
}

export const REF_RE: RegExp
export const CSS_VAR_PREFIX: string
export const TYPOGRAPHY_PROPS: Record<string, CompositePropMeta>
export const SHADOW_PROPS: Record<string, CompositePropMeta>

export const WEB_EXTENSION: 'org.pact.web'
export function mergeWebExtension(
  inherited: WebExtension | undefined,
  node: unknown
): WebExtension | undefined
export function letterSpacingToEm(letterSpacing: unknown, fontSize: unknown): string

export class TokenError extends Error {}

export function isTokenNode(node: unknown): node is TokenNodeLike
export function parseTokenRef(value: unknown): string | null
export function orderedEntries<T>(obj: Record<string, T>): Array<[string, T]>
export function stringifyTokens(value: unknown, indent?: string): string
export type DensityMode = 'comfortable' | 'compact'
export const DENSITY_MODES: DensityMode[]
export function getThemeFromPath(file: string): ThemeMode | null
export function getDensityFromPath(file: string): DensityMode | null
export function getTierFromPath(file: string): string | undefined
export function getFileStem(file: string): string
export function getCategoryFromPath(file: string): string
export function filterFilesForTheme<T extends Record<string, unknown>>(
  files: T,
  theme?: ThemeMode | null,
  density?: DensityMode | null
): T
export function flattenTokenFiles(
  files: Record<string, unknown>,
  theme?: ThemeMode | null,
  density?: DensityMode | null
): { tokens: Map<string, FlatToken>; issues: TokenIssue[] }
export function resolveTokenValue(
  value: unknown,
  tokens: Map<string, FlatToken>,
  stack?: string[]
): any
export function tryResolveToken(token: FlatToken, tokens: Map<string, FlatToken>): ResolvedTokenResult
export function collectTokenRefs(value: unknown, out?: string[]): string[]
export function dependsOnToken(
  candidateId: string,
  targetId: string,
  tokens: Map<string, FlatToken>,
  seen?: Set<string>
): boolean
export function buildTokenUsageMap(tokens: Map<string, FlatToken>): Map<string, string[]>
export function toCssVarName(path: string | string[]): string
export function dimensionToPx(dim: unknown): number | null
export function parseDimension(value: unknown): { value: number; unit: string }
export function dimensionToCss(v: unknown): string
export function fontFamilyToCss(v: unknown): string
export function valueToCss(type: string | undefined, v: unknown): string | null
export function formatTokenValue(type: string | undefined, v: unknown, web?: WebExtension): string
export function buildPreviewCss(
  tokens: Map<string, FlatToken>,
  darkTokens?: Map<string, FlatToken> | null
): { css: string; errors: TokenIssue[] }
